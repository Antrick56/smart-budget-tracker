import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { FormField, Input, Select, Button } from './ui';

export default function CategoryForm({ onSaved, editData, onCancel }) {
  const [form, setForm] = useState({ name: '', type: 'expense' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editData) {
      setForm({ name: editData.name || '', type: editData.type || 'expense' });
    } else {
      setForm({ name: '', type: 'expense' });
    }
  }, [editData]);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) {
      toast.error('Please enter a category name.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = { name: cleanName, type: form.type };
      if (editData) {
        await api.put(`/categories/${editData.id}`, payload);
        toast.success('Category updated!');
      } else {
        await api.post('/categories', payload);
        toast.success('Category created!');
      }
      setForm({ name: '', type: 'expense' });
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="Category Name" htmlFor="category-name" required>
        <Input
          id="category-name"
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          placeholder="e.g. Groceries, Freelance, Utilities"
        />
      </FormField>

      <FormField label="Category Type" htmlFor="category-type" required>
        <Select
          id="category-type"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </Select>
      </FormField>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2038]">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          {submitting ? 'Saving...' : editData ? 'Update Category' : 'Create Category'}
        </Button>
      </div>
    </form>
  );
}
