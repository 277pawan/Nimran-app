import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthCard } from '../../../components/AuthCard';
import { FormField } from '../../../components/FormField';
import { GoogleButton } from '../../../components/GoogleButton';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { colors } from '../../../theme';
import { isValidEmail } from '../authUtils';

type SignInScreenProps = {
  onRegister: () => void;
  onForgotPassword: () => void;
  onSignIn: (email: string) => void;
  onGoogleSignIn: () => void;
};

export function SignInScreen({
  onRegister,
  onForgotPassword,
  onSignIn,
  onGoogleSignIn,
}: SignInScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleSignIn = () => {
    const nextEmailError = isValidEmail(email) ? '' : 'Enter a valid email address.';
    const nextPasswordError = password.length >= 6 ? '' : 'Password must be at least 6 characters.';
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    onSignIn(email.trim());
  };

  return (
    <AuthCard>
      <View style={styles.tabs}>
        <View style={[styles.tab, styles.activeTab]}>
          <Text style={styles.activeTabText}>Sign In</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onRegister} style={styles.tab}>
          <Text style={styles.tabText}>Register</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>Sign in to your account</Text>
      <Text style={styles.description}>
        Access assigned client leads, plot inventory, and sales commissions.
      </Text>

      <View style={styles.form}>
        <FormField
          autoCapitalize="none"
          keyboardType="email-address"
          label="Work email"
          onBlur={() => setEmailError(isValidEmail(email) ? '' : 'Enter a valid email address.')}
          onChangeText={(value) => {
            setEmail(value);
            if (emailError) setEmailError(isValidEmail(value) ? '' : 'Enter a valid email address.');
          }}
          placeholder="name@company.com"
          value={email}
          error={emailError}
        />
        <View style={styles.passwordHeading}>
          <Text style={styles.label}>Password</Text>
          <Pressable accessibilityRole="button" onPress={onForgotPassword}>
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        </View>
        <FormField
          label=""
          onBlur={() => setPasswordError(password.length >= 6 ? '' : 'Password must be at least 6 characters.')}
          onChangeText={(value) => {
            setPassword(value);
            if (passwordError) {
              setPasswordError(value.length >= 6 ? '' : 'Password must be at least 6 characters.');
            }
          }}
          placeholder="Enter your password"
          secureToggle
          value={password}
          error={passwordError}
        />
        <PrimaryButton label="Sign In" onPress={handleSignIn} />
      </View>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>
      <GoogleButton label="Continue with Google" onPress={onGoogleSignIn} />
      <Text style={styles.demoNotice}>
        Demo mode: email sign-in is locally validated. Google sign-in and account services are not connected yet.
      </Text>
    </AuthCard>
  );
}

const styles = StyleSheet.create({
  tabs: {
    backgroundColor: '#E8ECF1',
    borderRadius: 12,
    flexDirection: 'row',
    marginBottom: 24,
    padding: 4,
  },
  tab: {
    alignItems: 'center',
    borderRadius: 9,
    flex: 1,
    justifyContent: 'center',
    minHeight: 40,
  },
  activeTab: {
    backgroundColor: colors.white,
  },
  tabText: {
    color: '#334155',
    fontSize: 13,
  },
  activeTabText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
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
    marginTop: 6,
  },
  form: {
    marginTop: 25,
  },
  passwordHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  label: {
    color: colors.text,
    fontSize: 13,
  },
  link: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '600',
  },
  demoNotice: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 20,
    paddingTop: 15,
  },
  divider: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
    marginTop: 18,
  },
  dividerLine: {
    backgroundColor: colors.border,
    flex: 1,
    height: 1,
  },
  dividerText: {
    color: colors.muted,
    fontSize: 12,
  },
});
