import React, { useState, useEffect } from 'react';
import { supabase } from '../config/supabase';
import { Users, Search, Trash2, Eye, Mail, Phone, Calendar, Shield, X, UserCheck, UserX } from 'lucide-react';

// User Details Modal Component
const UserDetailsModal = ({ user, onClose, onUserUpdate }) => {
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const toggleUserStatus = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ 
          is_active: !user.is_active,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) throw error;
      
      onUserUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating user status:', error);
      alert('Error updating user status: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large">
        <div className="modal-header">
          <h3>User Details</h3>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="modal-body">
          <div className="user-details-grid">
            <div className="detail-section">
              <h4>Basic Information</h4>
              <div className="detail-item">
                <span className="label">User ID:</span>
                <span className="value code">{user.id}</span>
              </div>
              <div className="detail-item">
                <span className="label">Email:</span>
                <span className="value">{user.email}</span>
              </div>
              <div className="detail-item">
                <span className="label">Email Verified:</span>
                <span className="value">
                  <span className={`status-badge ${user.email_verified ? 'green' : 'orange'}`}>
                    {user.email_verified ? 'Verified' : 'Not Verified'}
                  </span>
                </span>
              </div>
              <div className="detail-item">
                <span className="label">Account Created:</span>
                <span className="value">{new Date(user.created_at).toLocaleString()}</span>
              </div>
              <div className="detail-item">
                <span className="label">Last Sign In:</span>
                <span className="value">
                  {user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'Never'}
                </span>
              </div>
            </div>

            <div className="detail-section">
              <h4>Profile Information</h4>
              <div className="detail-item">
                <span className="label">First Name:</span>
                <span className="value">{user.first_name || 'Not set'}</span>
              </div>
              <div className="detail-item">
                <span className="label">Last Name:</span>
                <span className="value">{user.last_name || 'Not set'}</span>
              </div>
              <div className="detail-item">
                <span className="label">Phone:</span>
                <span className="value">{user.phone || 'Not set'}</span>
              </div>
            </div>

            <div className="detail-section">
              <h4>Account Status</h4>
              <div className="detail-item">
                <span className="label">Status:</span>
                <span className="value">
                  <span className={`status-badge ${user.is_active ? 'green' : 'red'}`}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </span>
              </div>
              <div className="detail-item">
                <span className="label">Role:</span>
                <span className="value">
                  <span className="status-badge blue">
                    {user.role || 'User'}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="modal-actions">
          <button 
            onClick={toggleUserStatus} 
            className={`btn ${user.is_active ? 'btn-warning' : 'btn-success'}`}
            disabled={loading}
          >
            {user.is_active ? <UserX size={16} /> : <UserCheck size={16} />}
            {loading ? 'Updating...' : (user.is_active ? 'Deactivate User' : 'Activate User')}
          </button>
          <button onClick={onClose} className="btn btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Confirmation Modal Component
const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, user }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="confirmation-modal">
        <div className="modal-header">
          <h3>{title}</h3>
          <button onClick={onClose} className="close-btn">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <p>{message}</p>
          {user && (
            <div className="user-warning">
              <strong>User: {user.email}</strong>
              {user.first_name && (
                <span> ({user.first_name} {user.last_name})</span>
              )}
            </div>
          )}
        </div>
        <div className="modal-actions">
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button onClick={onConfirm} className="btn btn-danger">
            Confirm Delete
          </button>
        </div>
      </div>
    </div>
  );
};

// Main User Management Component
const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    verified: 0
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setUsers(data || []);
      calculateStats(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (userList) => {
    const total = userList.length;
    const active = userList.filter(user => user.is_active).length;
    const inactive = total - active;
    const verified = userList.filter(user => user.email_verified).length;

    setStats({ total, active, inactive, verified });
  };

  const deleteUser = async (userId) => {
    try {
      // This will delete both the auth user and the public user record due to CASCADE
      const { error } = await supabase.auth.admin.deleteUser(userId);
      
      if (error) throw error;
      
      // Remove user from local state
      setUsers(prev => prev.filter(user => user.id !== userId));
      setShowDeleteModal(false);
      setUserToDelete(null);
      
      // Reload stats
      calculateStats(users.filter(user => user.id !== userId));
      
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Error deleting user: ' + error.message);
    }
  };

  const handleDeleteClick = (user) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      deleteUser(userToDelete.id);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setUserToDelete(null);
  };

  const viewUserDetails = (user) => {
    setSelectedUser(user);
    setShowUserDetails(true);
  };

  const closeUserDetails = () => {
    setShowUserDetails(false);
    setSelectedUser(null);
  };

  const handleUserUpdate = () => {
    loadUsers(); // Reload users after update
  };

  // Filter users based on search term
  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    return (
      user.email.toLowerCase().includes(searchLower) ||
      (user.first_name && user.first_name.toLowerCase().includes(searchLower)) ||
      (user.last_name && user.last_name.toLowerCase().includes(searchLower)) ||
      (user.phone && user.phone.includes(searchTerm)) ||
      user.id.toLowerCase().includes(searchLower)
    );
  });

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (user) => {
    if (!user.is_active) {
      return <span className="status-badge red">Inactive</span>;
    }
    if (user.email_verified) {
      return <span className="status-badge green">Verified</span>;
    }
    return <span className="status-badge orange">Unverified</span>;
  };

  if (loading) {
    return (
      <div className="admin-content">
        <div className="loading">Loading users...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="admin-header">
        <h1>
          <Users size={24} />
          User Management
        </h1>
        <div className="user-stats">
          <div className="stat-item">
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">Total Users</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.active}</span>
            <span className="stat-label">Active</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.inactive}</span>
            <span className="stat-label">Inactive</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.verified}</span>
            <span className="stat-label">Verified</span>
          </div>
        </div>
      </div>

      <div className="admin-controls">
        <div className="search-box with-icon">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search by email, name, phone, or user ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Status</th>
              <th>Phone</th>
              <th>Created</th>
              <th>Last Sign In</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="user-info">
                    <div className="user-avatar">
                      {user.first_name ? 
                        user.first_name.charAt(0).toUpperCase() : 
                        user.email.charAt(0).toUpperCase()
                      }
                    </div>
                    <div className="user-details">
                      <div className="user-name">
                        {user.first_name && user.last_name 
                          ? `${user.first_name} ${user.last_name}`
                          : 'No Name Set'
                        }
                      </div>
                      <div className="user-email">
                        <Mail size={14} />
                        {user.email}
                      </div>
                      <div className="user-id">
                        <Shield size={14} />
                        {user.id.slice(0, 8)}...
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  {getStatusBadge(user)}
                </td>
                <td>
                  <div className="user-phone">
                    {user.phone ? (
                      <>
                        <Phone size={14} />
                        {user.phone}
                      </>
                    ) : (
                      <span className="no-data">Not set</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="date-info">
                    <Calendar size={14} />
                    {formatDate(user.created_at)}
                  </div>
                </td>
                <td>
                  <div className="date-info">
                    {user.last_sign_in_at ? (
                      <>
                        <Calendar size={14} />
                        {formatDate(user.last_sign_in_at)}
                      </>
                    ) : (
                      <span className="no-data">Never</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="action-buttons">
                    <button 
                      onClick={() => viewUserDetails(user)}
                      className="btn-icon"
                      title="View Details"
                    >
                      <Eye size={16} />
                    </button>
                    
                    <button 
                      onClick={() => handleDeleteClick(user)}
                      className="btn-icon btn-danger"
                      title="Delete User"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredUsers.length === 0 && (
          <div className="no-data">
            <Users size={48} />
            <p>No users found matching your search criteria</p>
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="btn btn-secondary"
              >
                Clear Search
              </button>
            )}
          </div>
        )}
      </div>

      {showUserDetails && selectedUser && (
        <UserDetailsModal 
          user={selectedUser}
          onClose={closeUserDetails}
          onUserUpdate={handleUserUpdate}
        />
      )}

      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title="Delete User Account"
        message="Are you sure you want to permanently delete this user account? This action cannot be undone and will remove all user data including orders and affiliate information."
        user={userToDelete}
      />
    </div>
  );
};

export default AdminUsers;