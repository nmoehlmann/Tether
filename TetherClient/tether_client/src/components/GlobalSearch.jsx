import React, { useState, useRef, useEffect } from 'react'
import { HiMagnifyingGlass, HiUser, HiServerStack, HiUserGroup, HiXMark } from 'react-icons/hi2'
import '../styles/GlobalSearch.css'

const GlobalSearch = ({ 
  servers = [], 
  groupChats = [], 
  directMessages = [], 
  onNavigate 
}) => {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [filteredResults, setFilteredResults] = useState({
    servers: [],
    groupChats: [],
    friends: []
  })
  const searchRef = useRef(null)

  // Filter results based on query
  useEffect(() => {
    if (query.length < 1) {
      setFilteredResults({ servers: [], groupChats: [], friends: [] })
      setIsOpen(false)
      return
    }

    const searchTerm = query.toLowerCase().trim()

    const filteredServers = servers.filter(server =>
      server.name?.toLowerCase().includes(searchTerm) ||
      server.description?.toLowerCase().includes(searchTerm)
    )

    const filteredGroupChats = groupChats.filter(groupChat =>
      groupChat.name?.toLowerCase().includes(searchTerm) ||
      groupChat.description?.toLowerCase().includes(searchTerm)
    )

    // Extract friends from directMessages and filter them
    const filteredFriends = directMessages
      .filter(dm => dm.otherParticipant) // Ensure we have participant data
      .map(dm => ({
        ...dm.otherParticipant,
        threadId: dm.id // Store thread ID for navigation
      }))
      .filter(friend =>
        friend.username?.toLowerCase().includes(searchTerm) ||
        friend.displayName?.toLowerCase().includes(searchTerm) ||
        friend.name?.toLowerCase().includes(searchTerm)
      )

    setFilteredResults({
      servers: filteredServers,
      groupChats: filteredGroupChats,
      friends: filteredFriends
    })
    setIsOpen(true)
  }, [query, servers, groupChats, directMessages])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Handle result selection
  const handleSelect = (result, type) => {
    setQuery('')
    setIsOpen(false)
    
    if (type === 'server') {
      onNavigate('server', result.id)
    } else if (type === 'groupChat') {
      onNavigate('groupchat', result.id)
    } else if (type === 'friend') {
      onNavigate('dm', result.threadId)
    }
  }

  // Clear search
  const clearSearch = () => {
    setQuery('')
    setIsOpen(false)
  }

  const totalResults = filteredResults.servers.length + 
                      filteredResults.groupChats.length + 
                      filteredResults.friends.length

  return (
    <div className="global-search" ref={searchRef}>
      <div className="search-input-container">
        <HiMagnifyingGlass className="search-icon" />
        <input
          type="text"
          placeholder="Search servers, groups, friends..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="search-input"
        />
        {query && (
          <button onClick={clearSearch} className="search-clear">
            <HiXMark />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="search-dropdown">
          {totalResults === 0 ? (
            <div className="no-results">
              No results found for "{query}"
            </div>
          ) : (
            <>
              {/* Servers Section */}
              {filteredResults.servers.length > 0 && (
                <div className="search-section">
                  <div className="search-section-title">
                    <HiServerStack className="section-icon" />
                    <span>Servers ({filteredResults.servers.length})</span>
                  </div>
                  {filteredResults.servers.map(server => (
                    <div 
                      key={`server-${server.id}`}
                      className="search-result-item"
                      onClick={() => handleSelect(server, 'server')}
                    >
                      <div className="search-result-content">
                        <div className="search-result-name">{server.name}</div>
                        {server.description && (
                          <div className="search-result-subtitle">{server.description}</div>
                        )}
                      </div>
                      <div className="search-result-type">Server</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Group Chats Section */}
              {filteredResults.groupChats.length > 0 && (
                <div className="search-section">
                  <div className="search-section-title">
                    <HiUserGroup className="section-icon" />
                    <span>Group Chats ({filteredResults.groupChats.length})</span>
                  </div>
                  {filteredResults.groupChats.map(groupChat => (
                    <div 
                      key={`group-${groupChat.id}`}
                      className="search-result-item"
                      onClick={() => handleSelect(groupChat, 'groupChat')}
                    >
                      <div className="search-result-content">
                        <div className="search-result-name">{groupChat.name}</div>
                        {groupChat.description && (
                          <div className="search-result-subtitle">{groupChat.description}</div>
                        )}
                      </div>
                      <div className="search-result-type">Group</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Friends Section */}
              {filteredResults.friends.length > 0 && (
                <div className="search-section">
                  <div className="search-section-title">
                    <HiUser className="section-icon" />
                    <span>Friends ({filteredResults.friends.length})</span>
                  </div>
                  {filteredResults.friends.map(friend => (
                    <div 
                      key={`friend-${friend.id}`}
                      className="search-result-item"
                      onClick={() => handleSelect(friend, 'friend')}
                    >
                      <div className="search-result-content">
                        <div className="search-result-name">
                          {friend.displayName || friend.name || friend.username}
                        </div>
                        <div className="search-result-subtitle">@{friend.username}</div>
                      </div>
                      <div className="search-result-type">Friend</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default GlobalSearch
