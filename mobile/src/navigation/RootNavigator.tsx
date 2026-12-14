import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { LaunchScreen } from '../screens/auth/LaunchScreen';
import { PublicNav } from './PublicNav';
import { DistributorNav } from './DistributorNav';
import { OperatorNav } from './OperatorNav';
import { VendorNav } from './VendorNav';

export const RootNavigator = () => {
  const { user, token, isLoading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);

  // Return to public website whenever session is cleared/logged out
  useEffect(() => {
    if (!token || !user) {
      setShowLogin(false);
    }
  }, [token, user]);

  // Branded Launch Screen with Application Logo while initializing
  if (isLoading) {
    return <LaunchScreen />;
  }

  // If not logged in -> Show Public Website initially, or LoginScreen when Login is clicked
  if (!token || !user) {
    if (showLogin) {
      return <LoginScreen onBack={() => setShowLogin(false)} />;
    }
    return <PublicNav onLoginPress={() => setShowLogin(true)} />;
  }

  // Route strictly based on Mobile personas: Distributor & Operator
  if (user.role === 'distributor') {
    return <DistributorNav />;
  }

  if (user.role === 'operator') {
    return <OperatorNav />;
  }

  if (user.role === 'vendor') {
    return <VendorNav />;
  }

  // Fallback for duty operators
  return <OperatorNav />;
};
