import { useState } from 'react';
import { AuthShell } from '../../components/AuthShell';
import { DashboardNavigator } from '../dashboard/DashboardNavigator';
import { ForgotPasswordScreen, SetNewPasswordScreen } from './screens/RecoveryScreens';
import { RegisterScreen } from './screens/RegisterScreen';
import { SignInScreen } from './screens/SignInScreen';

type AuthScreen = 'signIn' | 'register' | 'forgotPassword' | 'newPassword' | 'dashboard';

export function AuthFlow() {
  const [screen, setScreen] = useState<AuthScreen>('signIn');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [displayName, setDisplayName] = useState('Rohan');

  const enterDemo = (name = 'Rohan') => {
    setDisplayName(name);
    setScreen('dashboard');
  };

  if (screen === 'dashboard') {
    return (
      <DashboardNavigator
        displayName={displayName}
        onSignOut={() => setScreen('signIn')}
      />
    );
  }

  return (
    <AuthShell>
      {screen === 'signIn' ? (
        <SignInScreen
          onForgotPassword={() => setScreen('forgotPassword')}
          onRegister={() => setScreen('register')}
          onSignIn={(email) => {
            const firstName = email.split('@')[0]?.split(/[._-]/)[0];
            enterDemo(firstName ? `${firstName[0].toUpperCase()}${firstName.slice(1)}` : 'Rohan');
          }}
          onGoogleSignIn={() => enterDemo()}
        />
      ) : null}
      {screen === 'register' ? (
        <RegisterScreen
          onGoogleSignUp={() => enterDemo()}
          onSignIn={() => setScreen('signIn')}
        />
      ) : null}
      {screen === 'forgotPassword' ? (
        <ForgotPasswordScreen
          onBack={() => setScreen('signIn')}
          onContinue={(email) => {
            setRecoveryEmail(email);
            setScreen('newPassword');
          }}
        />
      ) : null}
      {screen === 'newPassword' ? (
        <SetNewPasswordScreen
          email={recoveryEmail}
          onBack={() => setScreen('forgotPassword')}
          onDone={() => setScreen('signIn')}
        />
      ) : null}
    </AuthShell>
  );
}
