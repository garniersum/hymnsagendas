"use client"

import type React from "react"

interface TabButtonProps {
  title: string
  isActive: boolean
  onClick: () => void
}

export const TabButton: React.FC<TabButtonProps> = ({ title, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex-1 py-2 text-sm font-medium transition-colors ${
      isActive ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-500 hover:text-gray-700"
    }`}
  >
    {title}
  </button>
)
