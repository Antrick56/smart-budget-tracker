import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { usePreferences } from '../context/PreferencesContext';
import { FormField, Input, Button } from './ui';

export default function GoalForm({ onSaved, editData, onCancel }) {
  const { currencySymbol } = usePreferences();
  const [form, setForm] = useState({
    name: editData?.name || '',
    target_amount: editData?.target_amount !== undefined && editData?.target_amount !== null ? editData.target_amount : '',
    current_amount: editData?.current_amount !== undefined && editData?.current_amount !== null ? editData.current_amount : '',
    target_date: editData?.target_date ? editData.target_date.split('T')[0] : '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editData) {
      setForm({
        name: editData.name || '',
        target_amount: editData.target_amount !== undefined && editData.target_amount !== null ? editData.target_amount : '',
        current_amount: editData.current_amount !== undefined && editData.current_amount !== null ? editData.current_amount : '',
        target_date: editData.target_date ? editData.target_date.split('T')[0] : '',
      });
    } else {
      setForm({ name: '', target_amount: '', current_amount: '', target_date: '' });
    }
  }, [editData]);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      toast.error('Please enter a goal name.');
      return;
    }

    const targetVal = parseFloat(form.target_amount);
    if (isNaN(targetVal) || targetVal <= 0) {
      toast.error('Please enter a valid target amount greater than 0.');
      return;
    }

    const currentVal = form.current_amount !== '' && form.current_amount !== null && form.current_amount !== undefined
      ? parseFloat(form.current_amount)
      : 0;

    if (isNaN(currentVal) || currentVal < 0) {
      toast.error('Current saved amount cannot be negative.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: cleanName,
        target_amount: Math.round(targetVal * 100) / 100,
        current_amount: Math.round(currentVal * 100) / 100,
        target_date: form.target_date || null,
      };

      if (editData) {
        await api.put(`/goals/${editData.id}`, payload);
        toast.success('Goal updated successfully!');
      } else {
        await api.post('/goals', payload);
        toast.success('Goal created successfully!');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving goal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="Goal Name" htmlFor="goal-name" required>
        <Input
          id="goal-name"
          type="text"
          placeholder="e.g. Emergency Fund, New Laptop, Holiday Trip"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label={`Target Amount (${currencySymbol})`} htmlFor="goal-target" required>
          <Input
            id="goal-target"
            type="number"
            step="0.01"
            min="0.01"
            prefix={currencySymbol}
            placeholder="50000.00"
            value={form.target_amount}
            onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
            required
          />
        </FormField>

        <FormField
          label={editData ? `Current Saved (${currencySymbol})` : `Initial Saved (${currencySymbol})`}
          htmlFor="goal-current"
        >
          <Input
            id="goal-current"
            type="number"
            step="0.01"
            min="0"
            prefix={currencySymbol}
            placeholder="0.00"
            value={form.current_amount}
            onChange={(e) => setForm({ ...form, current_amount: e.target.value })}
          />
        </FormField>
      </div>

      <FormField label="Target Completion Date (Optional)" htmlFor="goal-date">
        <Input
          id="goal-date"
          type="date"
          value={form.target_date}
          onChange={(e) => setForm({ ...form, target_date: e.target.value })}
        />
      </FormField>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2038]">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading}>
          {loading ? 'Saving...' : editData ? 'Update Goal' : 'Create Goal'}
        </Button>
      </div>
    </form>
  );
}
