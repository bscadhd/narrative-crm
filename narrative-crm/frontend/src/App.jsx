import React, { useState, useEffect } from 'react';
import { Plus, Trash2, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

export default function NarrativeCRM() {
  const [customers, setCustomers] = useState([]);
  const [expandedCustomer, setExpandedCustomer] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState({});
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    industry: '',
    contact: ''
  });
  const [entryForm, setEntryForm] = useState({
    customerId: '',
    date: new Date().toISOString().split('T')[0],
    type: 'meeting',
    description: '',
    outcome: ''
  });

  // Load from persistent storage
  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await window.storage.get('crm-customers');
        if (result && result.value) {
          setCustomers(JSON.parse(result.value));
        }
      } catch (error) {
        console.log('Loading fresh data');
      }
    };
    loadData();
  }, []);

  // Save to persistent storage
  const saveCustomers = async (updatedCustomers) => {
    setCustomers(updatedCustomers);
    try {
      await window.storage.set('crm-customers', JSON.stringify(updatedCustomers));
    } catch (error) {
      console.error('Save error:', error);
    }
  };

  const generateSummary = async (customerId) => {
    const customer = customers.find(c => c.id === customerId);
    if (!customer || !customer.entries.length) return;

    setLoadingSummary(prev => ({ ...prev, [customerId]: true }));
    
    try {
      const entriesText = customer.entries
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(e => `${e.date} (${e.type}): ${e.description}${e.outcome ? ' - Outcome: ' + e.outcome : ''}`)
        .join('\n');

      // Call your backend API instead of Claude directly
      const response = await fetch('/api/generate-narrative', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerName: customer.name,
          company: customer.company,
          industry: customer.industry,
          entriesText: entriesText
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const data = await response.json();
      const summary = data.narrative;

      const updatedCustomers = customers.map(c => 
        c.id === customerId ? { ...c, narrative: summary } : c
      );
      saveCustomers(updatedCustomers);
    } catch (error) {
      console.error('Summary generation error:', error);
      alert('Error generating narrative. Make sure your backend is running and API key is configured.');
    } finally {
      setLoadingSummary(prev => ({ ...prev, [customerId]: false }));
    }
  };

  const addCustomer = () => {
    if (!formData.name || !formData.company) return;
    
    const newCustomer = {
      id: Date.now().toString(),
      ...formData,
      entries: [],
      narrative: 'Add interactions to generate relationship narrative...',
      createdAt: new Date().toISOString()
    };
    
    saveCustomers([...customers, newCustomer]);
    setFormData({ name: '', company: '', industry: '', contact: '' });
  };

  const addEntry = () => {
    if (!entryForm.customerId || !entryForm.description) return;
    
    const updatedCustomers = customers.map(c => {
      if (c.id === entryForm.customerId) {
        return {
          ...c,
          entries: [...c.entries, {
            id: Date.now().toString(),
            date: entryForm.date,
            type: entryForm.type,
            description: entryForm.description,
            outcome: entryForm.outcome
          }]
        };
      }
      return c;
    });
    
    saveCustomers(updatedCustomers);
    setEntryForm({
      customerId: '',
      date: new Date().toISOString().split('T')[0],
      type: 'meeting',
      description: '',
      outcome: ''
    });

    // Auto-generate summary after adding entry
    setTimeout(() => generateSummary(entryForm.customerId), 500);
  };

  const deleteEntry = (customerId, entryId) => {
    const updatedCustomers = customers.map(c => {
      if (c.id === customerId) {
        return {
          ...c,
          entries: c.entries.filter(e => e.id !== entryId)
        };
      }
      return c;
    });
    saveCustomers(updatedCustomers);
  };

  const deleteCustomer = (customerId) => {
    saveCustomers(customers.filter(c => c.id !== customerId));
  };

  const entryTypeColors = {
    meeting: 'bg-blue-100 text-blue-800',
    call: 'bg-purple-100 text-purple-800',
    email: 'bg-green-100 text-green-800',
    proposal: 'bg-orange-100 text-orange-800',
    negotiation: 'bg-red-100 text-red-800',
    success: 'bg-emerald-100 text-emerald-800',
    issue: 'bg-yellow-100 text-yellow-800'
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&family=Lora:wght@400;600&display=swap');
        
        body { 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Lora', serif;
          background: linear-gradient(135deg, #f8fafc 0%, #f0f4f8 50%, #e8f0f7 100%);
        }
        
        .narrative-text {
          font-family: 'Lora', serif;
          line-height: 1.8;
          color: #334155;
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-5xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Poppins' }}>
            Narrative CRM
          </h1>
          <p className="text-lg text-slate-600">AI-powered relationship intelligence that tells your customer story</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Add Customer Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500 sticky top-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-4" style={{ fontFamily: 'Poppins' }}>
                New Customer
              </h2>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Customer Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="text"
                  placeholder="Company"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="text"
                  placeholder="Industry"
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="text"
                  placeholder="Contact Info"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={addCustomer}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Plus size={18} /> Add Customer
                </button>
              </div>

              {/* Add Entry Section */}
              <div className="mt-8 pt-8 border-t border-slate-200">
                <h3 className="text-lg font-semibold text-slate-900 mb-4" style={{ fontFamily: 'Poppins' }}>
                  Log Interaction
                </h3>
                {customers.length > 0 ? (
                  <div className="space-y-3">
                    <select
                      value={entryForm.customerId}
                      onChange={(e) => setEntryForm({ ...entryForm, customerId: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Customer</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={entryForm.date}
                      onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <select
                      value={entryForm.type}
                      onChange={(e) => setEntryForm({ ...entryForm, type: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="meeting">Meeting</option>
                      <option value="call">Call</option>
                      <option value="email">Email</option>
                      <option value="proposal">Proposal</option>
                      <option value="negotiation">Negotiation</option>
                      <option value="success">Success</option>
                      <option value="issue">Issue</option>
                    </select>
                    <textarea
                      placeholder="What happened?"
                      value={entryForm.description}
                      onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent h-24"
                    />
                    <input
                      type="text"
                      placeholder="Outcome (optional)"
                      value={entryForm.outcome}
                      onChange={(e) => setEntryForm({ ...entryForm, outcome: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      onClick={addEntry}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition-colors"
                    >
                      Log Interaction
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">Add a customer first</p>
                )}
              </div>
            </div>
          </div>

          {/* Customers List */}
          <div className="lg:col-span-2 space-y-6">
            {customers.length === 0 ? (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <p className="text-slate-500 text-lg">No customers yet. Add one to get started.</p>
              </div>
            ) : (
              customers.map(customer => (
                <div key={customer.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
                  {/* Customer Header */}
                  <div
                    className="p-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white cursor-pointer hover:shadow-md transition-all"
                    onClick={() => setExpandedCustomer(expandedCustomer === customer.id ? null : customer.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="text-2xl font-bold" style={{ fontFamily: 'Poppins' }}>
                            {customer.name}
                          </h3>
                          <span className="text-blue-100 text-sm">{customer.company}</span>
                        </div>
                        <p className="text-blue-100 mt-1">{customer.industry}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {expandedCustomer === customer.id ? <ChevronUp /> : <ChevronDown />}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteCustomer(customer.id);
                          }}
                          className="p-2 hover:bg-red-500 rounded-lg transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  {expandedCustomer === customer.id && (
                    <div className="border-t border-slate-200">
                      {/* Narrative */}
                      <div className="p-6 bg-slate-50 border-b border-slate-200">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="text-lg font-semibold text-slate-900" style={{ fontFamily: 'Poppins' }}>
                            Relationship Narrative
                          </h4>
                          <button
                            onClick={() => generateSummary(customer.id)}
                            disabled={loadingSummary[customer.id]}
                            className="p-2 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <RefreshCw size={18} className={loadingSummary[customer.id] ? 'animate-spin' : ''} />
                          </button>
                        </div>
                        <div className="narrative-text">
                          {loadingSummary[customer.id] ? (
                            <p className="text-slate-500 italic">Generating narrative...</p>
                          ) : (
                            customer.narrative
                          )}
                        </div>
                      </div>

                      {/* Interaction Timeline */}
                      <div className="p-6">
                        <h4 className="text-lg font-semibold text-slate-900 mb-4" style={{ fontFamily: 'Poppins' }}>
                          Interaction Timeline ({customer.entries.length})
                        </h4>
                        {customer.entries.length === 0 ? (
                          <p className="text-slate-500">No interactions logged yet.</p>
                        ) : (
                          <div className="space-y-3">
                            {[...customer.entries].sort((a, b) => new Date(b.date) - new Date(a.date)).map(entry => (
                              <div key={entry.id} className="flex gap-4 p-4 bg-slate-50 rounded-lg">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${entryTypeColors[entry.type]}`}>
                                      {entry.type.charAt(0).toUpperCase() + entry.type.slice(1)}
                                    </span>
                                    <span className="text-sm text-slate-500">{entry.date}</span>
                                  </div>
                                  <p className="text-slate-700 mb-2">{entry.description}</p>
                                  {entry.outcome && (
                                    <p className="text-sm text-emerald-700 font-medium">✓ {entry.outcome}</p>
                                  )}
                                </div>
                                <button
                                  onClick={() => deleteEntry(customer.id, entry.id)}
                                  className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
