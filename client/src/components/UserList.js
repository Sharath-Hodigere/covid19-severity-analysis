import React from 'react';

const UserList = ({ users, currentUsername }) => {
  return (
    <div className="user-list">
      <div className="user-list-header">
        <h3>🟢 Online Users ({users.length})</h3>
      </div>
      <div className="user-list-content">
        {users.map((user, index) => (
          <div 
            key={index} 
            className={`user-item ${user === currentUsername ? 'current-user' : ''}`}
          >
            <span className="user-avatar">👤</span>
            <span className="user-name">
              {user}
              {user === currentUsername && <span className="you-label">(You)</span>}
            </span>
          </div>
        ))}
        {users.length === 0 && (
          <div className="no-users">
            <p>No users online</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserList;