import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AuthCard } from '../../../components/AuthCard';
import { FormField } from '../../../components/FormField';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { colors } from '../../../theme';
import { isValidEmail } from '../authUtils';

type ForgotPasswordScreenProps = {
  onBack: () => void;
  onContinue: (email: string) => void;
};

export function ForgotPasswordScreen({
  onBack,
  onContinue,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  const handleContinue = () => {
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address.');
      return;
    }
    setEmailError('');
    onContinue(email.trim());
  };

  return (
    <AuthCard>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>‹  Back to Sign In</Text>
      </Pressable>
      <Text style={styles.title}>Reset password</Text>
      <Text style={styles.description}>
        Enter your registered work email to start the recovery flow.
      </Text>
      <Text style={styles.demoNotice}>
        Recovery email delivery and verification are not connected in this demo.
      </Text>
      <FormField
        autoCapitalize="none"
        keyboardType="email-address"
        label="Work email"
        onBlur={() => setEmailError(email && !isValidEmail(email) ? 'Enter a valid email address.' : '')}
        onChangeText={(value) => {
          setEmail(value);
          if (emailError) setEmailError(isValidEmail(value) ? '' : 'Enter a valid email address.');
        }}
        placeholder="name@company.com"
        value={email}
        error={emailError}
      />
      <PrimaryButton label="Send Recovery Code" onPress={handleContinue} />
    </AuthCard>
  );
}

type SetNewPasswordScreenProps = {
  email: string;
  onBack: () => void;
  onDone: () => void;
};

export function SetNewPasswordScreen({
  email,
  onBack,
  onDone,
}: SetNewPasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmationError, setConfirmationError] = useState('');
  const [submitMessage, setSubmitMessage] = useState('');

  const handleSave = () => {
    const nextPasswordError = password.length >= 6 ? '' : 'Password must be at least 6 characters.';
    const nextConfirmationError =
      confirmation && confirmation === password ? '' : 'Passwords do not match.';
    setPasswordError(nextPasswordError);
    setConfirmationError(nextConfirmationError);
    if (nextPasswordError || nextConfirmationError) {
      return;
    }
    setSubmitMessage('Password reset is not connected yet. Your password has not been changed.');
  };

  return (
    <AuthCard>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
        <Text style={styles.backText}>‹  Back to recovery</Text>
      </Pressable>
      <Text style={styles.title}>Create new password</Text>
      <Text style={styles.description}>
        Set a new password for {email || 'your account'}.
      </Text>
      <Text style={styles.demoNotice}>
        Demo only: no recovery code was sent or verified, and changes will not be saved.
      </Text>
      <FormField
        label="New password"
        onBlur={() => setPasswordError(password.length >= 6 ? '' : 'Password must be at least 6 characters.')}
        onChangeText={(value) => {
          setPassword(value);
          setSubmitMessage('');
          if (passwordError) {
            setPasswordError(value.length >= 6 ? '' : 'Password must be at least 6 characters.');
          }
          if (confirmationError && confirmation) {
            setConfirmationError(value === confirmation ? '' : 'Passwords do not match.');
          }
        }}
        placeholder="Min. 6 characters"
        required
        secureToggle
        value={password}
        error={passwordError}
      />
      <FormField
        label="Confirm new password"
        onBlur={() =>
          setConfirmationError(confirmation && confirmation === password ? '' : 'Passwords do not match.')
        }
        onChangeText={(value) => {
          setConfirmation(value);
          setSubmitMessage('');
          if (confirmationError) {
            setConfirmationError(value && value === password ? '' : 'Passwords do not match.');
          }
        }}
        placeholder="Repeat new password"
        required
        secureToggle
        value={confirmation}
        error={confirmationError}
      />
      <PrimaryButton label="Save New Password" onPress={handleSave} />
      {submitMessage ? (
        <Text style={styles.submitMessage}>{submitMessage}</Text>
      ) : null}
      {submitMessage ? (
        <Pressable accessibilityRole="button" onPress={onDone} style={styles.doneButton}>
          <Text style={styles.doneText}>Back to Sign In</Text>
        </Pressable>
      ) : null}
    </AuthCard>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 18,
    paddingVertical: 2,
  },
  backText: {
    color: colors.muted,
    fontSize: 14,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  description: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    marginTop: 6,
  },
  demoNotice: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 10,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 18,
    padding: 11,
  },
  submitMessage: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 12,
  },
  doneButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingVertical: 5,
  },
  doneText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: '600',
  },
});
