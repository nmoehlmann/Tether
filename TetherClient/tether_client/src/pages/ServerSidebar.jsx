import React, { useState, useEffect } from 'react';
import '../styles/ServerSidebar.css'
import { serversService } from '../services/ServersService';
import Logo from '../assets/Logo.svg';

const ServerSidebar = ({ selectedServer, onServerSelect, currentUser }) => {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchServers = async () => {
      if (!currentUser?.id) return;
      
      try {
        setLoading(true);
        const userServers = await serversService.getServersForUser(currentUser.id);
        setServers(userServers || []);
      } catch (err) {
        console.error('Failed to fetch servers:', err);
        setError('Failed to load servers');
        setServers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchServers();
  }, [currentUser]);

  return (
    <div className="server-sidebar">
      {/* Home button for direct messages and group chats */}
      <div
        className={`server-icon home-button ${selectedServer === 'home' ? 'selected' : ''}`}
        onClick={() => onServerSelect('home')}
        title="Home"
      >
        <img className={'home-img'} src={Logo} alt="Tether" />
      </div>
      <div className="server-separator" />
      
      {/* Dynamic server list */}
      {loading ? (
        <div className="server-loading">...</div>
      ) : error ? (
        <div className="server-error" title={error}>⚠️</div>
      ) : (
        servers.map((server) => (
          <div
            key={server.id}
            className={`server-icon ${selectedServer === server.id ? 'selected' : ''}`}
            onClick={() => onServerSelect(server.id)}
            title={server.name}
          >
            {server.icon || server.name.charAt(0).toUpperCase()}
          </div>
        ))
      )}
    </div>
  );
};

export default ServerSidebar;