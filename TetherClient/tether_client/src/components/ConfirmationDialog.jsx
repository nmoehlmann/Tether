import React from 'react';
import { HiExclamationTriangle, HiBell, HiInformationCircle } from 'react-icons/hi2';
import '../styles/ConfirmationDialog.css';

const ConfirmationDialog = ({ 
  isOpen, 
  title = "Are you sure?", 
  message, 
  confirmText = "Confirm", 
  cancelText = "Cancel", 
  onConfirm, 
  onCancel,
  variant = "danger" // "danger", "warning", "info"
}) => {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
  };

  const handleCancel = () => {
    onCancel();
  };

  return (
    <div className="confirmation-overlay" onClick={handleCancel}>
      <div className="confirmation-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="confirmation-header">
          <div className={`confirmation-icon ${variant}`}>
            {variant === 'danger' && <HiExclamationTriangle />}
            {variant === 'warning' && <HiBell />}
            {variant === 'info' && <HiInformationCircle />}
          </div>
          <h3 className="confirmation-title">{title}</h3>
        </div>
        
        <div className="confirmation-body">
          <p className="confirmation-message">{message}</p>
        </div>
        
        <div className="confirmation-actions">
          <button 
            className="confirmation-button cancel-button"
            onClick={handleCancel}
          >
            {cancelText}
          </button>
          <button 
            className={`confirmation-button confirm-button ${variant}`}
            onClick={handleConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationDialog;
