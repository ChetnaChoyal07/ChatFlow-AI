
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  MessageSquare,
  Plus,
  Search,
  Settings,
  Send,
  Sparkles,
  Code,
  Lightbulb,
  Menu,
  Bot,
  User,
  Trash2,
  X,
  ArrowLeft,
  Copy,
  Check,
  Moon,
  Sun,
  Download,
  Info,
  Database,
  Pencil,
  Save,
} from 'lucide-react'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

type ChatMessage = {
  id: number
  role: 'user' | 'assistant'
  text: string
  createdAt?: number
}

type Conversation = {
  id: number
  title: string
  messages: ChatMessage[]
}

type UserProfile = {
  name: string
  email: string
}


// Code block with syntax highlighting and copy button
function CodeBlock({
  language,
  code,
}: {
  language: string
  code: string
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-gray-700 bg-[#282c34]">
      <div className="flex items-center justify-between border-b border-gray-700 px-4 py-2">
        <span className="text-xs font-medium text-gray-300">
          {language || 'Code'}
        </span>

        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-gray-300 transition hover:bg-gray-700 hover:text-white"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied!' : 'Copy code'}
        </button>
      </div>

      <SyntaxHighlighter
        language={language || 'text'}
        style={oneDark}
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: '16px',
          background: '#282c34',
          fontSize: '13px',
          lineHeight: '1.7',
          overflowX: 'auto',
        }}
        wrapLongLines
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

// Markdown renderer for AI responses
function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="markdown-content min-w-0 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => (
            <div className="my-3">{children}</div>
          ),

          code: ({ className, children, ...props }) => {
            const match = /language-([\w-]+)/.exec(className || '')
            const code = String(children).replace(/\n$/, '')

            const isBlock = Boolean(match) || code.includes('\n')

            if (isBlock) {
              return (
                <CodeBlock
                  language={match?.[1] || 'text'}
                  code={code}
                />
              )
            }

            return (
              <code
                {...props}
                className="rounded bg-violet-50 px-1.5 py-0.5 font-mono text-[0.9em] text-violet-700"
              >
                {children}
              </code>
            )
          },

          h1: ({ children }) => (
            <h1 className="mb-3 mt-5 text-2xl font-bold text-gray-900">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-2 mt-5 text-xl font-bold text-gray-900">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 text-lg font-semibold text-gray-900">
              {children}
            </h3>
          ),

          p: ({ children }) => (
            <p className="my-3 leading-7">
              {children}
            </p>
          ),

          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-1 pl-6">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="my-3 list-decimal space-y-1 pl-6">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1">{children}</li>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-4 border-violet-400 bg-violet-50 py-2 pl-4 pr-3 text-gray-600">
              {children}
            </blockquote>
          ),

          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),

          th: ({ children }) => (
            <th className="border-b border-gray-200 bg-gray-50 px-3 py-2 font-semibold text-gray-800">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="border-b border-gray-100 px-3 py-2">
              {children}
            </td>
          ),

          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet-600 underline hover:text-violet-800"
            >
              {children}
            </a>
          ),

          hr: () => (
            <hr className="my-4 border-gray-200" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

function App() {
  const [conversations, setConversations] = useState<Conversation[]>([])

  const [activeId, setActiveId] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'chat' | 'history' | 'settings'>('chat')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('chatflow-theme') === 'dark'
  })
  const [copiedMessageId, setCopiedMessageId] = useState<number | null>(null)
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const savedProfile = localStorage.getItem('chatflow-profile')
      return savedProfile
        ? JSON.parse(savedProfile) as UserProfile
        : { name: 'My Account', email: '' }
    } catch {
      return { name: 'My Account', email: '' }
    }
  })
  const [profileSaved, setProfileSaved] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const requestIdRef = useRef(0)

  const activeConversation = conversations.find(
    chat => chat.id === activeId
  )

  const messages = useMemo(
    () => activeConversation?.messages ?? [],
    [activeConversation]
  )

  // Save the selected theme in localStorage
  useEffect(() => {
    localStorage.setItem('chatflow-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  // Load conversations from MySQL
useEffect(() => {
  const loadConversations = async () => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/conversations'
      )

      if (!response.ok) {
        throw new Error('Could not load conversations')
      }

      const data: Conversation[] = await response.json()
      setConversations(data)
    } catch (error) {
      console.error('Failed to load conversations:', error)
    }
  }

  loadConversations()
}, [])


  // Save profile details on this device
  useEffect(() => {
    localStorage.setItem('chatflow-profile', JSON.stringify(profile))
  }, [profile])

  const updateProfile = (field: keyof UserProfile, value: string) => {
    setProfile(previous => ({ ...previous, [field]: value }))
    setProfileSaved(false)
  }

  const saveProfile = () => {
    const cleanName = profile.name.trim() || 'My Account'
    const cleanEmail = profile.email.trim()
    setProfile({ name: cleanName, email: cleanEmail })
    localStorage.setItem(
      'chatflow-profile',
      JSON.stringify({ name: cleanName, email: cleanEmail })
    )
    setProfileSaved(true)
  }

  const profileInitials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('') || 'U'

  // Keep the latest message visible, without repeatedly animating each stream chunk
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: isTyping ? 'auto' : 'smooth',
      block: 'end',
    })
  }, [messages, isTyping])

  // Cancel previous pending response
  const clearPendingResponse = () => {
    requestIdRef.current += 1
    setIsTyping(false)
  }

  // Create a readable title from the first user message
  const makeConversationTitle = (value: string) => {
    const clean = value.replace(/\s+/g, ' ').trim()
    return clean.length > 48 ? `${clean.slice(0, 48).trimEnd()}…` : clean
  }

  // Send message with streaming AI response
  const handleSend = async (text = message, regenerate = false, historyOverride?: ChatMessage[]) => {
    const trimmed = text.trim()

    if (!trimmed || isTyping) return

    // This function runs only after a user action, so generating IDs here is intentional.
    // eslint-disable-next-line react-hooks/purity
    const conversationId = activeId ?? Date.now()
    // Mutable holder keeps the permanent database ID available during streaming.
    const conversationIdHolder = { current: conversationId }

    const userMessage: ChatMessage = {
      // eslint-disable-next-line react-hooks/purity
      id: Date.now(),
      role: 'user',
      text: trimmed,
      // eslint-disable-next-line react-hooks/purity
      createdAt: Date.now(),
    }

    const existingConversation = conversations.find(
      chat => chat.id === conversationId
    )

    // eslint-disable-next-line react-hooks/purity
    const aiMessageId = Date.now() + 1
    const previousMessages = historyOverride ?? existingConversation?.messages ?? []
    const lastUserIndex = previousMessages.map(item => item.role).lastIndexOf('user')
    const messagesBeforeResponse = regenerate && lastUserIndex >= 0
      ? previousMessages.slice(0, lastUserIndex + 1)
      : previousMessages

    const updatedConversation: Conversation = {
      id: conversationId,
      title: historyOverride && historyOverride.length === 0
        ? makeConversationTitle(trimmed)
        : existingConversation?.title ?? makeConversationTitle(trimmed),
      messages: [
        ...messagesBeforeResponse,
        ...(regenerate ? [] : [userMessage]),
        {
          id: aiMessageId,
          role: 'assistant',
          text: '',
          // eslint-disable-next-line react-hooks/purity
          createdAt: Date.now(),
        },
      ],
    }

    setConversations(previous => [
      updatedConversation,
      ...previous.filter(chat => chat.id !== conversationId),
    ])

    setActiveId(conversationId)
    setView('chat')
    setMessage('')
    setSidebarOpen(false)
    setIsTyping(true)

    const currentRequest = ++requestIdRef.current

    try {
      const response = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId: existingConversation ? conversationId : undefined,
          messages: updatedConversation.messages
            .filter(item => item.id !== aiMessageId)
            .map(item => ({
              role: item.role,
              content: item.text,
            })),
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(
          data.error || 'Unable to get an AI response.'
        )
      }

      if (!response.body) {
        throw new Error(
          'Streaming is not supported by this browser.'
        )
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      let buffer = ''
      let aiText = ''
      let streamFinished = false

      // Process server-sent events
      const processEvent = (event: string) => {
        const dataLine = event
          .split(/\r?\n/)
          .find(line => line.trimStart().startsWith('data:'))

        if (!dataLine) return

        const data = dataLine
          .replace(/^\s*data:\s*/, '')
          .trim()

        if (!data) return

        if (data === '[DONE]') {
          streamFinished = true
          return
        }

        const parsed = JSON.parse(data)

        // The server assigns the permanent MySQL ID to a new conversation.
        if (parsed.conversationId) {
          const databaseId = Number(parsed.conversationId)

          if (Number.isSafeInteger(databaseId) && databaseId > 0) {
            const previousId = conversationIdHolder.current
            conversationIdHolder.current = databaseId

            if (previousId !== databaseId) {
              setConversations(previous =>
                previous.map(chat =>
                  chat.id === previousId
                    ? { ...chat, id: databaseId }
                    : chat
                )
              )

              setActiveId(current =>
                current === previousId ? databaseId : current
              )
            }
          }
        }

        if (parsed.error) {
          throw new Error(parsed.error)
        }

        if (typeof parsed.text === 'string') {
          aiText += parsed.text

          setConversations(previous =>
            previous.map(chat =>
              chat.id === conversationIdHolder.current
                ? {
                    ...chat,
                    messages: chat.messages.map(item =>
                      item.id === aiMessageId
                        ? {
                            ...item,
                            text: aiText,
                          }
                        : item
                    ),
                  }
                : chat
            )
          )
        }
      }

      // Read incoming streaming data
      while (!streamFinished) {
        const { value, done } = await reader.read()

        if (currentRequest !== requestIdRef.current) {
          await reader.cancel()
          return
        }

        if (done) {
          buffer += decoder.decode()
          break
        }

        buffer += decoder.decode(value, { stream: true })

        const events = buffer.split(/\r?\n\r?\n/)
        buffer = events.pop() ?? ''

        for (const event of events) {
          processEvent(event)

          if (streamFinished) break
        }
      }

      if (buffer.trim() && currentRequest === requestIdRef.current) {
        processEvent(buffer)
      }

      if (currentRequest === requestIdRef.current && !aiText) {
        throw new Error('The AI returned an empty response.')
      }
    } catch (error) {
      if (currentRequest !== requestIdRef.current) return

      const errorText =
        error instanceof Error
          ? `Sorry, ${error.message}`
          : 'Sorry, something went wrong. Please try again.'

      setConversations(previous =>
        previous.map(chat =>
          chat.id === conversationIdHolder.current
            ? {
                ...chat,
                messages: chat.messages.map(item =>
                  item.id === aiMessageId
                    ? {
                        ...item,
                        text: errorText,
                      }
                    : item
                ),
              }
            : chat
        )
      )
    } finally {
      if (currentRequest === requestIdRef.current) {
        setIsTyping(false)
      }
    }
  }

  // Start a new conversation
  const newChat = () => {
    clearPendingResponse()
    setActiveId(null)
    setMessage('')
    setView('chat')
    setSidebarOpen(false)
  }

  // Select previous conversation
  const selectChat = (id: number) => {
    clearPendingResponse()
    setActiveId(id)
    setView('chat')
    setSidebarOpen(false)
  }

  // Delete conversation from MySQL and then update the interface.
  const deleteChat = async (id: number) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/conversations/${id}`,
        { method: 'DELETE' }
      )

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Could not delete conversation.')
      }

      if (activeId === id) {
        clearPendingResponse()
        setActiveId(null)
      }

      setConversations(previous => previous.filter(chat => chat.id !== id))
    } catch (error) {
      console.error('Delete conversation failed:', error)
      alert(error instanceof Error ? error.message : 'Could not delete conversation.')
    }
  }

  // Edit a previous user message and regenerate the conversation from that point
  const saveEditedMessage = (messageId: number) => {
    const updatedText = editDraft.trim()
    if (!updatedText || !activeConversation || isTyping) return

    const messageIndex = activeConversation.messages.findIndex(
      item => item.id === messageId && item.role === 'user'
    )
    if (messageIndex < 0) return

    const historyBeforeEdit = activeConversation.messages.slice(0, messageIndex)
    const nextTitle = messageIndex === 0
      ? makeConversationTitle(updatedText)
      : activeConversation.title

    setConversations(previous => previous.map(chat =>
      chat.id === activeConversation.id
        ? { ...chat, title: nextTitle, messages: historyBeforeEdit }
        : chat
    ))

    setEditingMessageId(null)
    setEditDraft('')
    handleSend(updatedText, false, historyBeforeEdit)
  }

  const startEditingMessage = (item: ChatMessage) => {
    setEditingMessageId(item.id)
    setEditDraft(item.text)
  }

  // Clear all conversations from MySQL and then update the interface.
  const clearAllChats = async () => {
    if (conversations.length === 0) return

    const confirmed = window.confirm(
      'Are you sure you want to delete all conversations? This cannot be undone.'
    )
    if (!confirmed) return

    try {
      const response = await fetch(
        'http://localhost:5000/api/conversations',
        { method: 'DELETE' }
      )

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Could not delete conversations.')
      }

      clearPendingResponse()
      setConversations([])
      setActiveId(null)
      setMessage('')
      setSearch('')
      setView('chat')
      setSidebarOpen(false)
    } catch (error) {
      console.error('Clear conversations failed:', error)
      alert(error instanceof Error ? error.message : 'Could not delete conversations.')
    }
  }

  // Copy a complete AI response
  const copyResponse = async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMessageId(id)
      window.setTimeout(() => setCopiedMessageId(current => current === id ? null : current), 1800)
    } catch {
      setCopiedMessageId(null)
    }
  }

  // Regenerate the latest AI response using the last user message
  const regenerateResponse = () => {
    if (!activeConversation || isTyping) return
    const lastUserMessage = [...activeConversation.messages]
      .reverse()
      .find(item => item.role === 'user')
    if (!lastUserMessage) return
    handleSend(lastUserMessage.text, true)
  }

  // Export conversations as a JSON backup
  const exportChatHistory = () => {
    const backup = {
      app: 'ChatFlow AI',
      exportedAt: new Date().toISOString(),
      conversations,
    }

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `chatflow-ai-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  // Filter conversations
  const filteredConversations = conversations.filter(chat =>
    chat.title.toLowerCase().includes(search.toLowerCase())
  )

  // Handle Enter key
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className={`app-shell premium-ui flex h-screen overflow-hidden ${darkMode ? 'dark-mode' : ''}`}>
      <style>{`
        .premium-ui { --premium-accent: #7657e8; --premium-ink: #20213a; background: #f5f6fb; color: var(--premium-ink); }
        .premium-ui aside { background: linear-gradient(180deg, #ffffff 0%, #faf9ff 100%); border-color: #e9e7f4; box-shadow: 10px 0 36px rgba(36, 29, 82, .035); }
        .premium-ui aside > div:first-child { border-color: #eeecf6; }
        .premium-ui aside button, .premium-ui main button { transition: background-color .18s ease, color .18s ease, border-color .18s ease, transform .18s ease, box-shadow .18s ease; }
        .premium-ui aside button:active, .premium-ui main button:active { transform: scale(.98); }
        .premium-ui aside button.bg-violet-600, .premium-ui main button.bg-violet-600 { background: linear-gradient(135deg, #8064f2, #6243d5); box-shadow: 0 7px 18px rgba(105, 76, 218, .2); }
        .premium-ui aside button.bg-violet-600:hover, .premium-ui main button.bg-violet-600:hover { background: linear-gradient(135deg, #7255e8, #5738c8); box-shadow: 0 9px 22px rgba(105, 76, 218, .26); }
        .premium-ui aside button.bg-violet-50 { background: #f0edff; color: #6348cf; }
        .premium-ui aside button.rounded-lg:hover, .premium-ui aside button.rounded-xl:hover { background-color: #f3f1fb; }
        .premium-ui main { background: radial-gradient(ellipse at 50% 0%, rgba(226, 220, 255, .34), transparent 48%), #f7f8fc; }
        .premium-ui main > header { background: rgba(255,255,255,.88); border-color: #e9e7f2; backdrop-filter: blur(16px); box-shadow: 0 5px 24px rgba(36, 29, 82, .035); }
        .premium-ui main section { min-height: 0; }
        .premium-ui main section .rounded-2xl.border, .premium-ui main section .rounded-xl.border { border-color: #e9e7f3; box-shadow: 0 8px 28px rgba(36, 29, 82, .045); }
        .premium-ui main input, .premium-ui main textarea { border-color: #e5e2f0; }
        .premium-ui main input:focus, .premium-ui main textarea:focus { border-color: #9a87ed; box-shadow: 0 0 0 3px rgba(118, 87, 232, .11); }
        .premium-ui main form { border-color: #e7e3f2; box-shadow: 0 12px 36px rgba(44, 34, 99, .08); }
        .premium-ui main form:focus-within { border-color: #a99af0; box-shadow: 0 12px 36px rgba(44, 34, 99, .09), 0 0 0 3px rgba(118, 87, 232, .08); }
        .premium-ui .theme-toggle { background: #fff; border-color: #e8e5f1; }
        .premium-ui .theme-toggle:hover { background: #f2efff; color: #674bd6; }
        .premium-ui.dark-mode { background: #11121d; color: #f4f2ff; }
        .premium-ui.dark-mode aside { background: linear-gradient(180deg, #1c1b2b 0%, #191827 100%); border-color: #302d43; }
        .premium-ui.dark-mode aside > div:first-child { border-color: #302d43; }
        .premium-ui.dark-mode aside button.bg-violet-50 { background: #30294f; color: #c5b8ff; }
        .premium-ui.dark-mode aside button.rounded-lg:hover, .premium-ui.dark-mode aside button.rounded-xl:hover { background-color: #302d43; }
        .premium-ui.dark-mode main { background: radial-gradient(ellipse at 50% 0%, rgba(91, 70, 164, .16), transparent 48%), #11121d; }
        .premium-ui.dark-mode main > header { background: rgba(28,27,43,.9); border-color: #302d43; }
        .premium-ui.dark-mode main section .rounded-2xl.border, .premium-ui.dark-mode main section .rounded-xl.border { border-color: #37334c; }
        .premium-ui.dark-mode main form { background: #201f30; border-color: #39354e; }
        .premium-ui.dark-mode main input, .premium-ui.dark-mode main textarea { background-color: transparent; color: #f4f2ff; border-color: #39354e; }
        .premium-ui.dark-mode .theme-toggle { background: #28263a; border-color: #403b58; color: #d8ceff; }
        @media (max-width: 767px) { .premium-ui main > header { height: 68px; } .premium-ui aside { box-shadow: 18px 0 48px rgba(20, 16, 48, .16); } }
        @media (prefers-reduced-motion: reduce) { .premium-ui *, .premium-ui *::before, .premium-ui *::after { transition-duration: .01ms !important; animation-duration: .01ms !important; } }
      `}</style>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col
          border-r border-gray-200 bg-white transition-transform
          duration-300 md:relative md:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >

        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-gray-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
              <Sparkles size={22} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                ChatFlow AI
              </h1>
              <p className="text-xs text-gray-400">
                Your AI workspace
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* New Chat */}
        <div className="p-4">
          <button
            onClick={newChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
          >
            <Plus size={18} />
            New Chat
          </button>
        </div>

        {/* Search */}
        <div className="px-4 pb-4">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
            <Search size={17} className="text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Navigation */}
        <div className="px-4">
          <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Workspace
          </p>

          <button
            onClick={() => {
              setView('chat')
              setSidebarOpen(false)
            }}
            className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
              view === 'chat'
                ? 'bg-violet-50 text-violet-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <MessageSquare size={18} />
            Chat
          </button>

          <button
            onClick={() => {
              clearPendingResponse()
              setView('history')
              setSidebarOpen(false)
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
              view === 'history'
                ? 'bg-violet-50 text-violet-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Search size={18} />
            History
          </button>
        </div>

        {/* Recent Conversations */}
        <div className="mt-7 flex-1 overflow-y-auto px-4">
          <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Recent conversations
          </p>

          {filteredConversations.length === 0 ? (
            <p className="px-2 py-3 text-xs text-gray-400">
              No conversations yet
            </p>
          ) : (
            <div className="space-y-1">
              {filteredConversations.map(chat => (
                <div
                  key={chat.id}
                  className={`group flex items-center gap-2 rounded-lg px-3 py-2 ${
                    activeId === chat.id
                      ? 'bg-violet-50'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <button
                    onClick={() => selectChat(chat.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <MessageSquare
                      size={15}
                      className="shrink-0 text-gray-400"
                    />
                    <span className="truncate text-sm text-gray-600">
                      {chat.title}
                    </span>
                  </button>

                  <button
                    onClick={() => deleteChat(chat.id)}
                    title="Delete conversation"
                    className="rounded p-1 text-gray-400 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar footer */}
        <div className="border-t border-gray-100 p-4">
          <button
            onClick={() => {
              clearPendingResponse()
              setView('settings')
              setSidebarOpen(false)
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
              view === 'settings'
                ? 'bg-violet-50 text-violet-700'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Settings size={18} />
            Settings
          </button>

          <button
            onClick={clearAllChats}
            disabled={conversations.length === 0}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={18} />
            Clear all conversations
          </button>

          <div className="mt-4 flex items-center gap-3 rounded-xl bg-gray-50 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
              {profileInitials}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{profile.name || 'My Account'}</p>
              <p className="truncate text-xs text-gray-400">
                {profile.email || 'Personal workspace'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="flex h-20 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 md:hidden"
            >
              <Menu size={22} />
            </button>

            {view !== 'chat' ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setView('chat')}
                  className="rounded-lg p-2 hover:bg-gray-100"
                  aria-label="Back to chat"
                >
                  <ArrowLeft size={19} />
                </button>
                <h2 className="text-lg font-semibold">
                  {view === 'history' ? 'Chat History' : 'Settings'}
                </h2>
              </div>
            ) : (
              <div>
                <h2 className="text-lg font-semibold">
                  {activeConversation?.title || 'New Conversation'}
                </h2>
                <p className="text-xs text-gray-400">
                  ChatFlow AI Assistant
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setDarkMode(previous => !previous)}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="theme-toggle rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:bg-gray-100"
            >
              {darkMode ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <div className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs font-medium text-green-700">
                AI Connected
              </span>
            </div>
          </div>
        </header>

        {/* Settings view */}
        {view === 'settings' ? (
          <div className="flex-1 overflow-y-auto p-5 md:p-10">
            <div className="mx-auto max-w-3xl">
              <h2 className="mb-2 text-2xl font-bold">Settings</h2>
              <p className="mb-8 text-sm text-gray-500">
                Manage your ChatFlow AI preferences and conversation data.
              </p>

              <div className="space-y-5">
                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                      {profileInitials}
                    </div>
                    <div>
                      <h3 className="font-semibold">Your profile</h3>
                      <p className="text-sm text-gray-500">Personalize your ChatFlow AI account on this device.</p>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium">Display name</span>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={event => updateProfile('name', event.target.value)}
                        maxLength={40}
                        placeholder="Enter your name"
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium">Email (optional)</span>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={event => updateProfile('email', event.target.value)}
                        maxLength={100}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                      />
                    </label>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      onClick={saveProfile}
                      className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                    >
                      Save profile
                    </button>
                    {profileSaved && <span className="text-sm font-medium text-emerald-600">Profile saved on this device.</span>}
                  </div>
                  <p className="mt-3 text-xs text-gray-400">These details are stored locally in this browser. No account is created and no information is sent to a server.</p>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                      {darkMode ? <Moon size={20} /> : <Sun size={20} />}
                    </div>
                    <div>
                      <h3 className="font-semibold">Appearance</h3>
                      <p className="text-sm text-gray-500">Choose how ChatFlow AI looks.</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-4">
                    <div>
                      <p className="text-sm font-medium">Dark mode</p>
                      <p className="text-xs text-gray-500">Your preference is saved on this device.</p>
                    </div>
                    <button
                      onClick={() => setDarkMode(previous => !previous)}
                      role="switch"
                      aria-checked={darkMode}
                      className={`relative h-7 w-12 rounded-full transition ${darkMode ? 'bg-violet-600' : 'bg-gray-300'}`}
                      aria-label="Toggle dark mode"
                    >
                      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${darkMode ? 'left-6' : 'left-1'}`} />
                    </button>
                  </div>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                      <Database size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold">Chat preferences</h3>
                      <p className="text-sm text-gray-500">A quick overview of your saved chats.</p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-2xl font-bold tabular-nums">{conversations.length}</p>
                    <p className="text-xs text-gray-500">Saved conversations on this device</p>
                  </div>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                      <Download size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold">Data management</h3>
                      <p className="text-sm text-gray-500">Download a backup of your conversation history.</p>
                    </div>
                  </div>
                  <button
                    onClick={exportChatHistory}
                    disabled={conversations.length === 0}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download size={16} />
                    Export chat history
                  </button>
                  <p className="mt-2 text-xs text-gray-400">Exports a JSON file. Your chats remain saved in the app.</p>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                      <Info size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold">About ChatFlow AI</h3>
                      <p className="text-sm text-gray-500">Your personal AI-powered chat workspace.</p>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
                    <div><p className="text-xs text-gray-400">Application</p><p className="font-medium">ChatFlow AI</p></div>
                    <div><p className="text-xs text-gray-400">Version</p><p className="font-medium">1.0.0</p></div>
                    <div><p className="text-xs text-gray-400">Interface</p><p className="font-medium">React + TypeScript</p></div>
                    <div><p className="text-xs text-gray-400">AI integration</p><p className="font-medium">Google Gemini API</p></div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        ) : view === 'history' ? (
          <div className="flex-1 overflow-y-auto p-5 md:p-10">
            <div className="mx-auto max-w-3xl">
              <h2 className="mb-2 text-2xl font-bold">
                Your conversations
              </h2>

              <p className="mb-8 text-sm text-gray-500">
                Find and continue your previous conversations.
              </p>

              {filteredConversations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                  <MessageSquare
                    size={30}
                    className="mx-auto mb-3 text-gray-300"
                  />
                  <p className="font-medium text-gray-600">
                    No conversations found
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    Start a new chat to see it here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredConversations.map(chat => (
                    <div
                      key={chat.id}
                      className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 transition hover:border-violet-200 hover:shadow-sm"
                    >
                      <button
                        onClick={() => selectChat(chat.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                          <MessageSquare size={19} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {chat.title}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {chat.messages.length} messages
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => deleteChat(chat.id)}
                        className="ml-3 rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
                        title="Delete conversation"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Chat messages */}
            <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
              <div className="mx-auto max-w-3xl">

                {/* Welcome screen */}
                {messages.length === 0 && (
                  <div className="flex min-h-[65vh] flex-col items-center justify-center py-10 text-center">
                    <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                      <Sparkles size={30} />
                    </div>

                    <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                      How can I help you?
                    </h2>

                    <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
                      Welcome to ChatFlow AI. Ask questions, explore ideas,
                      write code, or get help with your everyday tasks.
                    </p>

                    <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        onClick={() =>
                          handleSend('Explain artificial intelligence in simple words.')
                        }
                        className="rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-violet-300 hover:shadow-md"
                      >
                        <Lightbulb
                          size={22}
                          className="mb-3 text-amber-500"
                        />
                        <p className="font-semibold">Learn something</p>
                        <p className="mt-1 text-sm text-gray-400">
                          Explain a topic in simple words
                        </p>
                      </button>

                      <button
                        onClick={() =>
                          handleSend('Give me some creative business ideas.')
                        }
                        className="rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-violet-300 hover:shadow-md"
                      >
                        <Sparkles
                          size={22}
                          className="mb-3 text-violet-500"
                        />
                        <p className="font-semibold">Generate ideas</p>
                        <p className="mt-1 text-sm text-gray-400">
                          Explore creative possibilities
                        </p>
                      </button>

                      <button
                        onClick={() =>
                          handleSend('Help me write a professional email.')
                        }
                        className="rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-violet-300 hover:shadow-md"
                      >
                        <MessageSquare
                          size={22}
                          className="mb-3 text-blue-500"
                        />
                        <p className="font-semibold">Write something</p>
                        <p className="mt-1 text-sm text-gray-400">
                          Create emails and useful content
                        </p>
                      </button>

                      <button
                        onClick={() =>
                          handleSend('Teach me React with a simple example.')
                        }
                        className="rounded-2xl border border-gray-200 bg-white p-5 text-left transition hover:border-violet-300 hover:shadow-md"
                      >
                        <Code
                          size={22}
                          className="mb-3 text-green-600"
                        />
                        <p className="font-semibold">Write code</p>
                        <p className="mt-1 text-sm text-gray-400">
                          Learn programming with examples
                        </p>
                      </button>
                    </div>
                  </div>
                )}

                {/* Message list */}
                <div className="space-y-6">
                  {messages.map(chatMessage => (
                    <div
                      key={chatMessage.id}
                      className={`flex gap-3 ${
                        chatMessage.role === 'user'
                          ? 'flex-row-reverse'
                          : 'flex-row'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          chatMessage.role === 'user'
                            ? 'bg-gray-200 text-gray-700'
                            : 'bg-violet-600 text-white'
                        }`}
                      >
                        {chatMessage.role === 'user' ? (
                          <User size={18} />
                        ) : (
                          <Bot size={19} />
                        )}
                      </div>

                      <div
                        className={`max-w-[85%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-7 ${
                          chatMessage.role === 'user'
                            ? 'rounded-tr-sm bg-violet-600 text-white'
                            : 'rounded-tl-sm border border-gray-200 bg-white text-gray-700 shadow-sm'
                        }`}
                      >
                        {chatMessage.role === 'user' ? (
                          editingMessageId === chatMessage.id ? (
                            <div className="min-w-[220px]">
                              <textarea
                                value={editDraft}
                                onChange={e => setEditDraft(e.target.value)}
                                rows={3}
                                autoFocus
                                className="w-full resize-y rounded-lg border border-white/40 bg-white/10 p-2 text-sm text-white outline-none placeholder:text-white/60"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  onClick={() => { setEditingMessageId(null); setEditDraft('') }}
                                  className="rounded-md px-2 py-1 text-xs text-white/80 hover:bg-white/15"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => saveEditedMessage(chatMessage.id)}
                                  disabled={!editDraft.trim() || isTyping}
                                  className="flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-violet-700 disabled:opacity-50"
                                >
                                  <Save size={13} /> Save & send
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="whitespace-pre-wrap break-words">
                                {chatMessage.text}
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/20 pt-2">
                                <span className="text-[10px] text-white/65">
                                  {new Date(chatMessage.createdAt ?? chatMessage.id).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                                </span>
                                <button
                                  onClick={() => startEditingMessage(chatMessage)}
                                  disabled={isTyping}
                                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-white/80 transition hover:bg-white/15 disabled:opacity-40"
                                  title="Edit and resend this message"
                                >
                                  <Pencil size={12} /> Edit
                                </button>
                              </div>
                            </>
                          )
                        ) : (
                          <>
                            <MarkdownMessage content={chatMessage.text} />
                            {chatMessage.text.trim() !== '' && (
                              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-2">
                                <span className="mr-auto text-[10px] text-gray-400">
                                  {new Date(chatMessage.createdAt ?? chatMessage.id).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                                </span>
                                <button
                                  onClick={() => copyResponse(chatMessage.id, chatMessage.text)}
                                  className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                                  title="Copy response"
                                >
                                  {copiedMessageId === chatMessage.id ? <Check size={14} /> : <Copy size={14} />}
                                  {copiedMessageId === chatMessage.id ? 'Copied!' : 'Copy'}
                                </button>
                                {!isTyping && chatMessage.id === messages[messages.length - 1]?.id && (
                                  <button
                                    onClick={regenerateResponse}
                                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                                    title="Regenerate response"
                                  >
                                    <Sparkles size={14} />
                                    Regenerate
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Typing indicator */}
                  {isTyping && messages[messages.length - 1]?.text === '' && (
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
                        <Bot size={19} />
                      </div>

                      <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-gray-200 bg-white px-5 py-4 shadow-sm">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-500" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-500 [animation-delay:150ms]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-500 [animation-delay:300ms]" />
                      </div>
                    </div>
                  )}
                </div>

                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Message input */}
            <div className="shrink-0 bg-[#f8f9fc] px-4 pb-5 pt-2 md:px-8">
              <div className="mx-auto max-w-3xl">
                <form
                  onSubmit={e => {
                    e.preventDefault()
                    handleSend()
                  }}
                  className="flex items-end gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm transition focus-within:border-violet-300 focus-within:ring-2 focus-within:ring-violet-100"
                >
                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Message ChatFlow AI..."
                    rows={1}
                    className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-gray-400"
                  />

                  {isTyping ? (
                    <button
                      type="button"
                      onClick={clearPendingResponse}
                      className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-red-500 px-3 text-sm font-semibold text-white transition hover:bg-red-600"
                      title="Stop generating"
                    >
                      <span className="h-2.5 w-2.5 rounded-sm bg-white" />
                      Stop
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!message.trim()}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send size={18} />
                    </button>
                  )}
                </form>

                <p className="mt-3 text-center text-xs text-gray-400">
                  ChatFlow AI · Powered by Google Gemini
                </p>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App
