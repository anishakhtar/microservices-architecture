import React, { useState, useEffect, useCallback } from 'react';
import { FiArrowLeft, FiActivity, FiServer, FiZap, FiRefreshCw, FiChevronRight, FiCheck, FiX, FiAlertTriangle } from 'react-icons/fi';

const serviceDefs = [
  { id: 'gateway', name: 'API Gateway', port: 8080, color: '#3b82f6', x: 50, y: 50, dependencies: [] },
  { id: 'auth', name: 'Auth Service', port: 8081, color: '#8b5cf6', x: 50, y: 35, dependencies: ['gateway'] },
  { id: 'user', name: 'User Service', port: 8082, color: '#10b981', x: 25, y: 55, dependencies: ['gateway', 'auth'] },
  { id: 'product', name: 'Product Service', port: 8083, color: '#f59e0b', x: 75, y: 55, dependencies: ['gateway', 'auth'] },
  { id: 'order', name: 'Order Service', port: 8084, color: '#ef4444', x: 35, y: 75, dependencies: ['gateway', 'auth', 'product', 'user'] },
  { id: 'payment', name: 'Payment Service', port: 8085, color: '#06b6d4', x: 65, y: 75, dependencies: ['order'] },
  { id: 'notification', name: 'Notification Service', port: 8086, color: '#ec4899', x: 50, y: 90, dependencies: ['order', 'payment', 'user'] },
];

const endpointsByService = {
  gateway: ['GET /api/*', 'POST /api/*', 'Rate Limiting', 'Load Balancing'],
  auth: ['POST /auth/login', 'POST /auth/register', 'POST /auth/refresh', 'GET /auth/verify'],
  user: ['GET /users', 'GET /users/:id', 'PUT /users/:id', 'DELETE /users/:id'],
  product: ['GET /products', 'GET /products/:id', 'POST /products', 'PUT /products/:id'],
  order: ['GET /orders', 'POST /orders', 'GET /orders/:id', 'PUT /orders/:id/status'],
  payment: ['POST /payments/charge', 'GET /payments/:id', 'POST /payments/refund'],
  notification: ['POST /notifications/email', 'POST /notifications/push', 'GET /notifications'],
};

const tracePaths = [
  { label: 'User Login', path: ['gateway', 'auth', 'user'] },
  { label: 'Browse Products', path: ['gateway', 'auth', 'product'] },
  { label: 'Place Order', path: ['gateway', 'auth', 'user', 'product', 'order', 'payment', 'notification'] },
  { label: 'Payment Refund', path: ['gateway', 'auth', 'order', 'payment', 'notification'] },
];

const eventSimulation = [
  { from: 'order', to: 'notification', event: 'OrderPlaced', data: '{"orderId": "ORD-1234", "amount": 99.99}' },
  { from: 'order', to: 'payment', event: 'PaymentRequested', data: '{"orderId": "ORD-1234", "amount": 99.99}' },
  { from: 'payment', to: 'notification', event: 'PaymentConfirmed', data: '{"transactionId": "TXN-5678"}' },
  { from: 'user', to: 'order', event: 'UserUpdated', data: '{"userId": 42, "email": "..."}' },
];

const MicroservicesDemo = ({ onBack }) => {
  const [services, setServices] = useState(() =>
    serviceDefs.map((s) => ({ ...s, status: 'healthy', instances: 2 + Math.floor(Math.random() * 3), uptime: 99.5 + Math.random() * 0.5, errorRate: (Math.random() * 0.5).toFixed(2), latency: 20 + Math.floor(Math.random() * 60) }))
  );
  const [selectedService, setSelectedService] = useState(null);
  const [activeTrace, setActiveTrace] = useState(null);
  const [traceStep, setTraceStep] = useState(-1);
  const [traceLog, setTraceLog] = useState([]);
  const [events, setEvents] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const runTrace = useCallback((trace) => {
    setActiveTrace(trace);
    setTraceStep(0);
    setTraceLog([]);
    let i = 0;
    const interval = setInterval(() => {
      if (i >= trace.path.length) {
        clearInterval(interval);
        setTraceLog((prev) => [...prev, { type: 'complete', msg: '✅ Request completed successfully', time: Date.now() }]);
        setTimeout(() => setActiveTrace(null), 1500);
        return;
      }
      const svc = trace.path[i];
      const status = 200;
      setTraceLog((prev) => [...prev, { type: 'hop', svc, status, msg: `→ ${serviceDefs.find((s) => s.id === svc)?.name} (${status})`, time: Date.now() }]);
      setTraceStep(i + 1);
      i++;
    }, 600);
    return () => clearInterval(interval);
  }, []);

  const simulateEvent = useCallback(() => {
    const ev = eventSimulation[Math.floor(Math.random() * eventSimulation.length)];
    setEvents((prev) => [{ ...ev, id: Date.now(), time: Date.now() }, ...prev].slice(0, 10));
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const iv = setInterval(simulateEvent, 3000);
    return () => clearInterval(iv);
  }, [autoRefresh, simulateEvent]);

  return (
    <section className="micro-demo">
      <div className="container">
        <div className="demo-header">
          <button className="btn-back" onClick={onBack}>
            <FiArrowLeft size={20} /> Back to Portfolio
          </button>
          <h2 className="section-title">Microservices Architecture Demo</h2>
          <p className="section-subtitle">Distributed system with service discovery, message queuing, and containerized deployment</p>
        </div>

        <div className="micro-controls">
          <span className="micro-trace-label"><FiZap size={16} /> Simulate Request:</span>
          {tracePaths.map((t, i) => (
            <button key={i} className={`micro-trace-btn ${activeTrace?.label === t.label ? 'active' : ''}`} onClick={() => runTrace(t)} disabled={activeTrace !== null}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="micro-layout">
          <div className="micro-topology-panel">
            <div className="micro-topology">
              <svg viewBox="0 0 100 100" className="topology-svg">
                {serviceDefs.map((s) =>
                  s.dependencies.map((dep) => {
                    const from = serviceDefs.find((d) => d.id === dep);
                    if (!from) return null;
                    return (
                      <line
                        key={`${dep}-${s.id}`}
                        x1={from.x} y1={from.y} x2={s.x} y2={s.y}
                        stroke={activeTrace && activeTrace.path.includes(dep) && activeTrace.path.includes(s.id) &&
                          Math.abs(activeTrace.path.indexOf(dep) - activeTrace.path.indexOf(s.id)) === 1
                          ? 'var(--color-primary)' : 'var(--color-border)'
                        }
                        strokeWidth={activeTrace && activeTrace.path.includes(dep) && activeTrace.path.includes(s.id) &&
                          Math.abs(activeTrace.path.indexOf(dep) - activeTrace.path.indexOf(s.id)) === 1 ? 3 : 1}
                        strokeDasharray={activeTrace && activeTrace.path.includes(dep) && activeTrace.path.includes(s.id) &&
                          Math.abs(activeTrace.path.indexOf(dep) - activeTrace.path.indexOf(s.id)) === 1 ? 'none' : '4,3'}
                      />
                    );
                  })
                )}
                {serviceDefs.map((s) => {
                  const svc = services.find((sv) => sv.id === s.id);
                  const isActive = activeTrace && traceStep > 0 && activeTrace.path.slice(0, traceStep).includes(s.id);
                  return (
                    <g key={s.id} onClick={() => setSelectedService(s)} style={{ cursor: 'pointer' }}>
                      <circle cx={s.x} cy={s.y} r={isActive ? 7 : 6}
                        fill={svc?.status === 'healthy' ? '#10b981' : svc?.status === 'degraded' ? '#f59e0b' : '#ef4444'}
                        stroke={isActive ? 'var(--color-primary)' : 'none'}
                        strokeWidth={isActive ? 2 : 0}
                      />
                      <circle cx={s.x} cy={s.y} r={9} fill="none"
                        stroke={isActive ? 'var(--color-primary)' : 'var(--color-border)'}
                        strokeWidth={0.5} opacity={isActive ? 1 : 0.5}
                      />
                      <text x={s.x} y={s.y + 13} textAnchor="middle" fill="var(--color-text-secondary)" fontSize="3.5" fontWeight="500">{s.name}</text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {selectedService && (
              <div className="micro-service-detail">
                <div className="micro-detail-header">
                  <h4>{selectedService.name}</h4>
                  <button className="detail-close" onClick={() => setSelectedService(null)}>✕</button>
                </div>
                <div className="micro-detail-metrics">
                  <div className="detail-metric"><span>Status</span><span className="status-badge healthy"><FiCheck /> Healthy</span></div>
                  <div className="detail-metric"><span>Port</span><span>{selectedService.port}</span></div>
                  <div className="detail-metric"><span>Instances</span><span>{services.find((s) => s.id === selectedService.id)?.instances}</span></div>
                  <div className="detail-metric"><span>Uptime</span><span>{services.find((s) => s.id === selectedService.id)?.uptime.toFixed(1)}%</span></div>
                  <div className="detail-metric"><span>Error Rate</span><span className="error">{services.find((s) => s.id === selectedService.id)?.errorRate}%</span></div>
                  <div className="detail-metric"><span>Latency</span><span>{services.find((s) => s.id === selectedService.id)?.latency}ms</span></div>
                </div>
                <div className="micro-detail-endpoints">
                  <h5>Endpoints</h5>
                  {endpointsByService[selectedService.id]?.map((ep, i) => (
                    <div key={i} className="endpoint-item">{ep}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="micro-side-panel">
            <div className="micro-panel-section">
              <div className="micro-panel-header">
                <h3><FiActivity size={16} /> Trace Log</h3>
                {activeTrace && <button className="micro-clear-btn" onClick={() => { setActiveTrace(null); setTraceLog([]); setTraceStep(-1); }}><FiX size={14} /> Clear</button>}
              </div>
              <div className="trace-log">
                {traceLog.length === 0 ? (
                  <div className="trace-empty">Click a trace button above to simulate a request flowing through the services</div>
                ) : (
                  traceLog.map((log, i) => (
                    <div key={i} className={`trace-entry ${log.type === 'complete' ? 'complete' : ''}`}>
                      <span className="trace-time">{new Date(log.time).toLocaleTimeString()}</span>
                      <span className="trace-msg">{log.msg}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="micro-panel-section">
              <div className="micro-panel-header">
                <h3><FiZap size={16} /> Event Stream <span className="event-badge">RabbitMQ</span></h3>
                <button className="micro-clear-btn" onClick={() => setAutoRefresh(!autoRefresh)}>
                  <FiRefreshCw size={14} className={autoRefresh ? '' : 'stopped'} /> {autoRefresh ? 'Auto' : 'Paused'}
                </button>
              </div>
              <div className="event-stream">
                {events.length === 0 ? (
                  <div className="trace-empty">Waiting for events...</div>
                ) : (
                  events.map((ev) => (
                    <div key={ev.id} className="event-entry">
                      <div className="event-route">
                        <span className="event-from" style={{ color: serviceDefs.find((s) => s.id === ev.from)?.color }}>{ev.from}</span>
                        <FiChevronRight size={12} />
                        <span className="event-to" style={{ color: serviceDefs.find((s) => s.id === ev.to)?.color }}>{ev.to}</span>
                      </div>
                      <span className="event-name">{ev.event}</span>
                      <span className="event-data">{ev.data}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="micro-services-bar">
          <h3><FiServer size={16} /> Service Overview</h3>
          <div className="service-mini-cards">
            {services.map((svc) => (
              <div key={svc.id} className={`svc-mini-card ${selectedService?.id === svc.id ? 'selected' : ''}`}
                onClick={() => setSelectedService(svc)}
              >
                <div className="svc-mini-header">
                  <span className="svc-mini-dot" style={{ background: svc.status === 'healthy' ? '#10b981' : svc.status === 'degraded' ? '#f59e0b' : '#ef4444' }}></span>
                  <span className="svc-mini-name">{svc.name}</span>
                </div>
                <div className="svc-mini-metrics">
                  <span>{svc.instances} pods</span>
                  <span>{svc.latency}ms</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MicroservicesDemo;

