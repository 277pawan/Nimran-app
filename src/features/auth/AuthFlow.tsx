import { useState } from 'react';
import { Alert } from 'react-native';
import { AuthShell } from '../../components/AuthShell';
import { DashboardNavigator } from '../dashboard/DashboardNavigator';
import { login, removeAuthToken, storeAuthToken } from '../../api/authApi';
import { ForgotPasswordScreen, SetNewPasswordScreen } from './screens/RecoveryScreens';
import { RegisterScreen } from './screens/RegisterScreen';
import { SignInScreen } from './screens/SignInScreen';

type AuthScreen = 'signIn' | 'register' | 'forgotPassword' | 'newPassword' | 'dashboard';

export function AuthFlow() {
  const [screen, setScreen] = useState<AuthScreen>('signIn');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [displayName, setDisplayName] = useState('');

  const handleSignIn = async (email: string, password: string) => {
    const response = await login(email, password);
    await storeAuthToken(response.token);
    const name = response.user.full_name;
    const emailName = email.split('@')[0] || email;
    setDisplayName(typeof name === 'string' ? name : emailName);
    setScreen('dashboard');
  };

  const handleSignOut = async () => {
    try {
      await removeAuthToken();
      setScreen('signIn');
    } catch (error) {
      Alert.alert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  if (screen === 'dashboard') {
    return (
      <DashboardNavigator
        displayName={displayName}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <AuthShell>
      {screen === 'signIn' ? (
        <SignInScreen
          onForgotPassword={() => setScreen('forgotPassword')}
          onRegister={() => setScreen('register')}
          onSignIn={handleSignIn}
        />
      ) : null}
      {screen === 'register' ? (
        <RegisterScreen
          onSignIn={() => setScreen('signIn')}
        />
      ) : null}
      {screen === 'forgotPassword' ? (
        <ForgotPasswordScreen
          onBack={() => setScreen('signIn')}
          onContinue={(email, token) => {
            setRecoveryEmail(email);
            setResetToken(token);
            setScreen('newPassword');
          }}
        />
      ) : null}
      {screen === 'newPassword' ? (
        <SetNewPasswordScreen
          email={recoveryEmail}
          resetToken={resetToken}
          onBack={() => setScreen('forgotPassword')}
          onDone={() => setScreen('signIn')}
        />
      ) : null}
    </AuthShell>
  );
}
