import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthCard } from '../../../components/AuthCard';
import { FormField } from '../../../components/FormField';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { colors } from '../../../theme';
import { requestPasswordReset, resetPassword, verifyResetOtp } from '../../../api/authApi';
import { isValidEmail } from '../authUtils';

type ForgotPasswordScreenProps = {
  onBack: () => void;
  onContinue: (email: string, resetToken: string) => void;
};

export function ForgotPasswordScreen({
  onBack,
  onContinue,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [requestError, setRequestError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (resendCooldown === 0) return;
    const timer = setTimeout(() => setResendCooldown((remaining) => remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleContinue = async () => {
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address.');
      return;
    }
    setEmailError('');
    setRequestError('');
    setIsSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setOtpRequested(true);
      setOtp('');
      setResendCooldown(60);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not send a reset code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setRequestError('Enter the 6-digit code from your email.');
      return;
    }
    setRequestError('');
    setIsSubmitting(true);
    try {
      const token = await verifyResetOtp(email.trim(), otp);
      onContinue(email.trim(), token);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not verify the reset code.');
    } finally {
      setIsSubmitting(false);
    }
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
      <FormField
        autoCapitalize="none"
        editable={!otpRequested}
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
      {otpRequested ? (
        <>
          <FormField
            keyboardType="number-pad"
            label="6-digit reset code"
            maxLength={6}
            onChangeText={(value) => {
              setOtp(value.replace(/\D/g, ''));
              setRequestError('');
            }}
            placeholder="Enter code"
            value={otp}
          />
          <View style={styles.recoveryActions}>
            <PrimaryButton
              disabled={isSubmitting}
              label={isSubmitting ? 'Verifying...' : 'Verify reset code'}
              onPress={handleVerifyOtp}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting || resendCooldown > 0 }}
              disabled={isSubmitting || resendCooldown > 0}
              onPress={handleContinue}
              style={styles.resendButton}
            >
              <Text style={[styles.resendText, (isSubmitting || resendCooldown > 0) && styles.resendDisabled]}>
                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend reset code'}
              </Text>
            </Pressable>
          </View>
        </>
      ) : (
        <PrimaryButton
          disabled={isSubmitting}
          label={isSubmitting ? 'Sending code...' : 'Send Recovery Code'}
          onPress={handleContinue}
        />
      )}
      {requestError ? <Text accessibilityRole="alert" style={styles.requestError}>{requestError}</Text> : null}
    </AuthCard>
  );
}

type SetNewPasswordScreenProps = {
  email: string;
  resetToken: string;
  onBack: () => void;
  onDone: () => void;
};

export function SetNewPasswordScreen({
  email,
  resetToken,
  onBack,
  onDone,
}: SetNewPasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmationError, setConfirmationError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async () => {
    const nextPasswordError = password.length >= 6 ? '' : 'Password must be at least 6 characters.';
    const nextConfirmationError =
      confirmation && confirmation === password ? '' : 'Passwords do not match.';
    setPasswordError(nextPasswordError);
    setConfirmationError(nextConfirmationError);
    if (nextPasswordError || nextConfirmationError) {
      return;
    }
    setRequestError('');
    setIsSubmitting(true);
    try {
      await resetPassword(email, resetToken, password, confirmation);
      Alert.alert('Password updated', 'Your password has been changed.');
      onDone();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not reset your password.');
    } finally {
      setIsSubmitting(false);
    }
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
      <FormField
        label="New password"
        onBlur={() => setPasswordError(password.length >= 6 ? '' : 'Password must be at least 6 characters.')}
        onChangeText={(value) => {
          setPassword(value);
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
      <PrimaryButton
        disabled={isSubmitting}
        label={isSubmitting ? 'Saving...' : 'Save New Password'}
        onPress={handleSave}
      />
      {requestError ? <Text accessibilityRole="alert" style={styles.requestError}>{requestError}</Text> : null}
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
  recoveryActions: {
    gap: 8,
  },
  resendButton: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  resendText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '600',
  },
  resendDisabled: {
    color: colors.muted,
  },
  requestError: {
    color: colors.error,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 12,
  },
});
