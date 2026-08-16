
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface UserForm {
  name: string;
  username: string;
  password: string;
  confirmPassword: string;
  role: 'admin' | 'staff' | 'user';
}

export default function NewUserPage() {
  const [formData, setFormData] = useState<UserForm>({
    name: '',
    username: '',
    password: '',
    confirmPassword: '',
    role: 'staff'
  });
  const [loading, setLoading] = useState(false);
  
  const { user } = useAuth();
  const { post } = useApi();
  const router = useRouter();

  useEffect(() => {
    // Check if user is admin
    if (!user || user.role !== 'admin') {
      router.push('/');
      return;
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.username || !formData.password) {
      alert('Please fill in all required fields');
      return;
    }

    if (formData.password.length < 4) {
      alert('Password must be at least 4 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await post('/api/users', {
        name: formData.name,
        username: formData.username,
        password: formData.password,
        role: formData.role
      });

      if (response.success) {
        alert('User created successfully!');
        router.push('/admin');
      } else {
        alert(response.error || 'Failed to create user');
      }
    } catch (error) {
      alert('Error creating user');
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title="Add New User" />
      
      <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Add New User</h1>
            <p className="text-gray-600 mt-2">Create a new user account with appropriate role</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label="Full Name *"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter user's full name"
                required
              />

              <Input
                label="Username *"
                value={formData.username}
                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                placeholder="Enter username"
                helperText="Username must be unique"
                required
              />

              <Input
                label="Password *"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                placeholder="Enter password (min 4 characters)"
                required
              />

              <Input
                label="Confirm Password *"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                placeholder="Confirm password"
                required
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  User Role *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as 'admin' | 'staff' | 'user' }))}
                  className="input-field"
                  required
                >
                  <option value="admin">Admin - Full access to all features</option>
                  <option value="staff">Staff - Can take orders and view customers</option>
                  <option value="user">User - Regular customer access</option>
                </select>
                <p className="mt-1 text-sm text-gray-500">
                  {formData.role === 'admin' && 'Admin users can manage customers, packages, and other users.'}
                  {formData.role === 'staff' && 'Staff can take orders and view customer information.'}
                  {formData.role === 'user' && 'Regular users have limited access.'}
                </p>
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Creating User...' : 'Create User'}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => router.push('/admin')}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

