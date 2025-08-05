import React from 'react'
import logoImage from '../assets/Logo.jpg'
import '../styles/LogoLoadingSpinner.css'

const LogoLoadingSpinner = ({ text = "Loading...", size = "60px", className = "" }) => {
  return (
    <div className={`logo-loading-container ${className}`}>
      <img 
        src={logoImage} 
        alt="Tether Logo" 
        className="logo-loading-spinner"
        style={{ width: size, height: size }}
      />
      {text && <div className="logo-loading-text">{text}</div>}
    </div>
  )
}

export default LogoLoadingSpinner
