'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChevronDown, Search, X, Menu } from 'lucide-react'
import { FiSend } from 'react-icons/fi'
import { FiMessageSquare } from 'react-icons/fi'

// Type definitions
interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  preview: string
  timestamp: Date
  messages: Message[]
}

interface AgentResponse {
  status: 'success' | 'error'
  result: {
    response: string
    action_taken?: string
    data?: Record<string, unknown>
    suggestions?: string[]
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

interface ApiResponse {
  success: boolean
  response: AgentResponse
  raw_response: string
  agent_id: string
  user_id: string
  session_id: string
  timestamp: string
}

// Agent ID constant
const AGENT_ID = '695d493328a3f341188df336'

// Sample conversation data
const SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    title: 'Account Access Issue',
    preview: 'I cannot log into my account...',
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    messages: [
      {
        id: '1-1',
        type: 'user',
        content: 'I cannot log into my account',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        id: '1-2',
        type: 'agent',
        content: 'I understand you are having trouble accessing your account. Let me help you with that. First, could you please confirm if you are seeing any specific error messages when you try to log in?',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 60000)
      }
    ]
  },
  {
    id: '2',
    title: 'Billing Question',
    preview: 'When will I be charged for the service?',
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    messages: [
      {
        id: '2-1',
        type: 'user',
        content: 'When will I be charged for the service?',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      }
    ]
  },
  {
    id: '3',
    title: 'Feature Request',
    preview: 'Can you add dark mode support?',
    timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    messages: [
      {
        id: '3-1',
        type: 'user',
        content: 'Can you add dark mode support?',
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
      }
    ]
  }
]

// Typing Indicator Component
function TypingIndicator() {
  return (
    <div className="flex gap-1 items-center py-3 px-4">
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
    </div>
  )
}

// Chat Message Component
interface ChatMessageProps {
  message: Message
}

function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 px-4`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-lg ${
          isUser
            ? 'bg-blue-600 text-white rounded-br-none'
            : 'bg-gray-100 text-gray-900 rounded-bl-none'
        }`}
      >
        <p className="text-sm font-medium whitespace-pre-wrap break-words">{message.content}</p>
        <p className={`text-xs mt-2 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}

// Conversation Sidebar Component
interface ConversationSidebarProps {
  conversations: Conversation[]
  activeConversation: Conversation | null
  onSelectConversation: (conversation: Conversation) => void
  onNewConversation: () => void
  isOpen: boolean
  onClose: () => void
}

function ConversationSidebar({
  conversations,
  activeConversation,
  onSelectConversation,
  onNewConversation,
  isOpen,
  onClose
}: ConversationSidebarProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.preview.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 lg:hidden z-40"
          onClick={onClose}
        ></div>
      )}

      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 z-50 transform transition-transform duration-300 lg:transform-none lg:static
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-bold text-gray-900 text-lg">Messages</h2>
          <button
            onClick={onClose}
            className="lg:hidden p-1 hover:bg-gray-100 rounded"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* New Conversation Button */}
        <div className="p-4">
          <Button
            onClick={onNewConversation}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            New Conversation
          </Button>
        </div>

        {/* Search */}
        <div className="px-4 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-gray-50 border-gray-200"
            />
          </div>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1">
          <div className="px-4 space-y-2">
            {filteredConversations.length > 0 ? (
              filteredConversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => {
                    onSelectConversation(conversation)
                    onClose()
                  }}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    activeConversation?.id === conversation.id
                      ? 'bg-blue-50 border border-blue-200'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <p className="font-medium text-sm text-gray-900 truncate">
                    {conversation.title}
                  </p>
                  <p className="text-xs text-gray-500 truncate mt-1">
                    {conversation.preview}
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    {conversation.timestamp.toLocaleDateString()}
                  </p>
                </button>
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500">No conversations found</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </>
  )
}

// Main Chat Component
function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>(SAMPLE_CONVERSATIONS)
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(
    SAMPLE_CONVERSATIONS[0]
  )
  const [messages, setMessages] = useState<Message[]>(SAMPLE_CONVERSATIONS[0].messages)
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  // Handle new conversation
  const handleNewConversation = () => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: 'New Conversation',
      preview: 'Start typing...',
      timestamp: new Date(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          type: 'agent',
          content: 'Hello! How can I help you today? I\'m here to answer questions about our products and services.',
          timestamp: new Date()
        }
      ]
    }
    setConversations([newConversation, ...conversations])
    setActiveConversation(newConversation)
    setMessages(newConversation.messages)
    setError(null)
  }

  // Handle select conversation
  const handleSelectConversation = (conversation: Conversation) => {
    setActiveConversation(conversation)
    setMessages(conversation.messages)
    setError(null)
  }

  // Handle send message
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    // Add user message to chat
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      type: 'user',
      content: inputValue,
      timestamp: new Date()
    }

    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInputValue('')
    setIsLoading(true)
    setError(null)

    try {
      // Call agent API
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: AGENT_ID
        })
      })

      const data: ApiResponse = await response.json()

      if (data.success && data.response) {
        const agentResponse = data.response
        const agentMessage: Message = {
          id: `msg-${Date.now()}-agent`,
          type: 'agent',
          content: agentResponse.result.response,
          timestamp: new Date()
        }

        const updatedMessages = [...newMessages, agentMessage]
        setMessages(updatedMessages)

        // Update conversation
        if (activeConversation) {
          const updatedConversation = {
            ...activeConversation,
            messages: updatedMessages,
            preview: userMessage.content.substring(0, 50),
            timestamp: new Date()
          }
          setActiveConversation(updatedConversation)
          setConversations(
            conversations.map((conv) =>
              conv.id === activeConversation.id ? updatedConversation : conv
            )
          )
        }
      } else {
        const errorMsg = data.raw_response || 'Failed to get response from agent'
        setError(errorMsg)
        // Add error message to chat
        const errorMessage: Message = {
          id: `msg-${Date.now()}-error`,
          type: 'agent',
          content: `Sorry, I encountered an error: ${errorMsg}`,
          timestamp: new Date()
        }
        setMessages([...newMessages, errorMessage])
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Network error occurred'
      setError(errorMsg)
      const errorMessage: Message = {
        id: `msg-${Date.now()}-error`,
        type: 'agent',
        content: `Sorry, I encountered an error: ${errorMsg}. Please try again.`,
        timestamp: new Date()
      }
      setMessages([...newMessages, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Handle keyboard enter
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <ConversationSidebar
        conversations={conversations}
        activeConversation={activeConversation}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded"
            >
              <Menu className="h-5 w-5 text-gray-700" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white">
                <FiMessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h1 className="font-bold text-gray-900">Support Chat</h1>
                <p className="text-xs text-gray-500">We typically reply within minutes</p>
              </div>
            </div>
          </div>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            Online
          </Badge>
        </div>

        {/* Messages Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto bg-white">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiMessageSquare className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Start a Conversation</h3>
                <p className="text-gray-500 text-sm max-w-xs">
                  Ask us anything about our products and services. We're here to help!
                </p>
              </div>
            </div>
          ) : (
            <div className="py-4">
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              {isLoading && <TypingIndicator />}
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="px-4 py-3 bg-red-50 border-t border-red-200">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="Type your question..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
              className="flex-1 bg-gray-50 border-gray-200 placeholder:text-gray-400"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4"
            >
              <FiSend className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}

// Main Home Component
export default function Home() {
  return <ChatInterface />
}
