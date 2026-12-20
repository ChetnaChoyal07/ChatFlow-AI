
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const { rateLimit } = require('express-rate-limit')
const dotenv = require('dotenv')
const { GoogleGenAI } = require('@google/genai')
const pool = require('./db')

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000
const FRONTEND_URL =
  process.env.FRONTEND_URL || 'http://localhost:5173'

if (!process.env.GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is missing from server/.env')
  process.exit(1)
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
})

// Security
app.use(helmet())

app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ['GET', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type'],
  })
)

app.use(express.json({ limit: '100kb' }))

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please try again in a minute.',
  },
})

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'ChatFlow AI server is running!',
  })
})

// Get all saved conversations and their messages
app.get('/api/conversations', async (req, res, next) => {
  try {
    const [conversations] = await pool.execute(
      `SELECT id, title, created_at, updated_at
       FROM conversations
       ORDER BY updated_at DESC`
    )

    const [messages] = await pool.execute(
      `SELECT id, conversation_id, role, content, created_at
       FROM messages
       ORDER BY id ASC`
    )

    const result = conversations.map((conversation) => ({
      id: Number(conversation.id),
      title: conversation.title,
      messages: messages
        .filter(
          (message) =>
            Number(message.conversation_id) === Number(conversation.id)
        )
        .map((message) => ({
          id: Number(message.id),
          role: message.role,
          text: message.content,
          createdAt: new Date(message.created_at).getTime(),
        })),
    }))

    res.json(result)
  } catch (error) {
    next(error)
  }
})

// Delete one conversation
app.delete('/api/conversations/:id', async (req, res, next) => {
  try {
    const conversationId = Number(req.params.id)

    if (!Number.isSafeInteger(conversationId) || conversationId <= 0) {
      return res.status(400).json({
        error: 'Invalid conversation ID.',
      })
    }

    const [result] = await pool.execute(
      'DELETE FROM conversations WHERE id = ?',
      [conversationId]
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: 'Conversation not found.',
      })
    }

    res.json({
      success: true,
      message: 'Conversation deleted successfully.',
    })
  } catch (error) {
    next(error)
  }
})

// Delete all conversations
app.delete('/api/conversations', async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM conversations')

    res.json({
      success: true,
      message: 'All conversations deleted successfully.',
    })
  } catch (error) {
    next(error)
  }
})

// Chat endpoint with database storage and Gemini streaming
app.post('/api/chat', chatLimiter, async (req, res) => {
  const { messages, conversationId } = req.body

  // Validate messages
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > 20
  ) {
    return res.status(400).json({
      error: 'Messages must contain between 1 and 20 items.',
    })
  }

  for (const message of messages) {
    if (
      !message ||
      !['user', 'assistant'].includes(message.role) ||
      typeof message.content !== 'string' ||
      message.content.trim().length === 0 ||
      message.content.length > 12000
    ) {
      return res.status(400).json({
        error: 'Invalid message format.',
      })
    }
  }

  let connection
  let savedConversationId

  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()

    const firstUserMessage = messages.find(
      (message) => message.role === 'user'
    )

    const title = firstUserMessage
      ? firstUserMessage.content.trim().slice(0, 255)
      : 'New Chat'

    if (conversationId !== undefined && conversationId !== null) {
      const id = Number(conversationId)

      if (!Number.isSafeInteger(id) || id <= 0) {
        await connection.rollback()
        return res.status(400).json({
          error: 'Invalid conversation ID.',
        })
      }

      const [existing] = await connection.execute(
        'SELECT id FROM conversations WHERE id = ?',
        [id]
      )

      if (existing.length === 0) {
        await connection.rollback()
        return res.status(404).json({
          error: 'Conversation not found.',
        })
      }

      savedConversationId = id

      await connection.execute(
        `UPDATE conversations
         SET title = ?
         WHERE id = ?`,
        [title, savedConversationId]
      )

      // Replace stored history to support editing and regenerating.
      await connection.execute(
        'DELETE FROM messages WHERE conversation_id = ?',
        [savedConversationId]
      )
    } else {
      const [result] = await connection.execute(
        'INSERT INTO conversations (title) VALUES (?)',
        [title]
      )

      savedConversationId = result.insertId
    }

    // Save the messages sent by the frontend.
    for (const message of messages) {
      await connection.execute(
        `INSERT INTO messages (conversation_id, role, content)
         VALUES (?, ?, ?)`,
        [
          savedConversationId,
          message.role,
          message.content.trim(),
        ]
      )
    }

    await connection.commit()
    connection.release()
    connection = null
  } catch (error) {
    if (connection) {
      await connection.rollback()
      connection.release()
    }

    console.error('Database error:', error.message)

    return res.status(500).json({
      error: 'Could not save your conversation.',
    })
  }

  // Start Server-Sent Events streaming.
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  // Send the database conversation ID to the frontend.
  res.write(
    `data: ${JSON.stringify({
      conversationId: savedConversationId,
    })}\n\n`
  )

  let assistantText = ''

  try {
    // Gemini uses "model" for assistant messages.
    const contents = messages.map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content.trim() }],
    }))

    const stream = await ai.models.generateContentStream({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents,
    })

    for await (const chunk of stream) {
      const text = chunk.text

      if (text) {
        assistantText += text

        res.write(
          `data: ${JSON.stringify({
            text,
          })}\n\n`
        )
      }
    }

    // Save the completed assistant response.
    if (assistantText.trim()) {
      await pool.execute(
        `INSERT INTO messages (conversation_id, role, content)
         VALUES (?, 'assistant', ?)`,
        [savedConversationId, assistantText]
      )
    }

    res.write('data: [DONE]\n\n')
    res.end()
  } catch (error) {
    console.error('Gemini or streaming error:', error.message)

    if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          error: 'Sorry, something went wrong while generating the response.',
        })}\n\n`
      )

      res.write('data: [DONE]\n\n')
      res.end()
    }
  }
})

// Error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error.message)

  if (res.headersSent) {
    return res.end()
  }

  res.status(500).json({
    error: 'Internal server error.',
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`ChatFlow AI server running at http://localhost:${PORT}`)
  console.log('AI provider: Google Gemini')
})
