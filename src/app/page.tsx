'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { LoginForm } from '@/types';
import { useLocale } from '@/hooks/useLocale';

export default function LoginPage() {
  const [formData, setFormData] = useState<LoginForm>({
    username: '',
    password: '',
  });
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { user, login } = useAuth();
  const { post } = useApi();
  const router = useRouter();
  const { locale, t } = useLocale();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        router.push('/admin');
      } else if (user.role === 'staff') {
        router.push('/staff');
      } else if (user.role === 'user') {
        router.push('/user');
      } else {
        router.push('/staff');
      }
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await post('/api/auth/login', formData);
      
      if (response.success && response.data) {
        login(response.data.user, response.data.token);
        // Redirect will happen in useEffect
      } else {
        setError(response.error || t('login.failed'));
      }
    } catch (err) {
      setError(t('login.networkError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <img 
            src="/thefitbarlogo.png" 
            alt="The Fitbar Logo" 
            className="mx-auto h-20 w-auto mb-6"
            onError={(e) => {
              // Hide logo if it fails to load
              e.currentTarget.style.display = 'none';
            }}
          />
          <h2 className="text-center text-3xl font-extrabold text-gray-900">
            {t('login.title')}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {t('login.subtitle')}
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <Input
              label={t('login.username')}
              name="username"
              type="text"
              required
              value={formData.username}
              onChange={handleChange}
              placeholder={t('login.usernamePlaceholder')}
            />
            
            <Input
              label={t('login.password')}
              name="password"
              type="password"
              required
              value={formData.password}
              onChange={handleChange}
              placeholder={t('login.passwordPlaceholder')}
            />
          </div>

          <div>
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? t('login.signingIn') : t('login.signIn')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

