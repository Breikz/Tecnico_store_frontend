import React from 'react'

function Metric({ label, value, icon }) { return <div className="metric-card card flex items-center gap-[14px]"><span className="metric-icon grid shrink-0 place-items-center">{icon}</span><div><strong>{value}</strong><small>{label}</small></div></div> }

export default Metric

