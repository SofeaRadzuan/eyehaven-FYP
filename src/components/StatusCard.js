import React from "react";

function StatusCard({ title, value, extraClass = "" }) {
  return (
    <div className={`status-card ${extraClass}`}>
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default StatusCard;