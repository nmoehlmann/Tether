import React, { useState } from 'react'
import { HiDocumentChartBar, HiXMark } from 'react-icons/hi2'
import { reportsService } from '../services/ReportsService'
import '../styles/ReportsModal.css'

const ReportsModal = ({ isOpen, onClose, selectedServer }) => {
  const [reportData, setReportData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const generateReport = async () => {
    if (!selectedServer?.id) {
      setError('No server selected')
      return
    }

    setIsLoading(true)
    setError(null)
    
    try {
      const report = await reportsService.getUserActivityReport(selectedServer.id)
      setReportData(report)
    } catch (error) {
      console.error('Failed to generate report:', error)
      setError('Failed to generate report. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setReportData(null)
    setError(null)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay">
      <div className="modal-container reports-modal">
        <div className="modal-header">
          <h2>
            <HiDocumentChartBar className="modal-icon" />
            User Activity Report
          </h2>
          <button onClick={handleClose} className="modal-close-button">
            <HiXMark />
          </button>
        </div>

        <div className="modal-body">
          <div className="report-controls">
            <div className="server-info">
              <h3>Server: {selectedServer?.name || 'No server selected'}</h3>
              <p>Generate a user activity report showing message counts and join dates for all members.</p>
            </div>
            
            <div className="report-actions">
              <button 
                onClick={generateReport} 
                disabled={isLoading || !selectedServer}
                className="generate-button"
              >
                {isLoading ? 'Generating Report...' : 'Generate User Activity Report'}
              </button>
            </div>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}
          </div>

          {reportData && (
            <div className="report-results">
              <div className="report-header">
                <h4>{reportData.title}</h4>
                <div className="report-meta">
                  <p><strong>Generated:</strong> {new Date(reportData.generatedAt).toLocaleString()}</p>
                  <p><strong>Server:</strong> {reportData.serverName}</p>
                  <p><strong>Total Users:</strong> {reportData.totalUsers}</p>
                </div>
              </div>

              <div className="report-table-container">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Messages Sent</th>
                      <th>Join Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.data.map((row, index) => (
                      <tr key={index}>
                        <td className="username-cell">{row.username}</td>
                        <td className="messages-cell">{row.messagesSent.toLocaleString()}</td>
                        <td className="date-cell">
                          {new Date(row.joinDate).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ReportsModal
