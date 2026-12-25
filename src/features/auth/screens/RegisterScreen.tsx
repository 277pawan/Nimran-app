import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthCard } from '../../../components/AuthCard';
import { FormField } from '../../../components/FormField';
import { GoogleButton } from '../../../components/GoogleButton';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { colors } from '../../../theme';
import { isValidEmail } from '../authUtils';

type RegisterScreenProps = {
  onSignIn: () => void;
  onGoogleSignUp: () => void;
};

type FieldName =
  | 'name'
  | 'email'
  | 'phone'
  | 'experience'
  | 'password'
  | 'confirmation';

type FieldErrors = Partial<Record<FieldName, string>>;

export function RegisterScreen({ onSignIn, onGoogleSignUp }: RegisterScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const [branch, setBranch] = useState('');
  const [department, setDepartment] = useState('');
  const [experience, setExperience] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitMessage, setSubmitMessage] = useState('');

  const getFieldError = (field: FieldName, value: string) => {
    switch (field) {
      case 'name':
        return value.trim() ? '' : 'Enter your full name.';
      case 'email':
        return isValidEmail(value) ? '' : 'Enter a valid email address.';
      case 'phone':
        return value.replace(/\D/g, '').length >= 7
          ? ''
          : 'Enter a valid phone number with at least 7 digits.';
      case 'experience':
        return !value.trim() || /^\d{1,2}$/.test(value.trim())
          ? ''
          : 'Enter years as a whole number from 0 to 99.';
      case 'password':
        return value.length >= 6 ? '' : 'Password must be at least 6 characters.';
      case 'confirmation':
        return value.length > 0 && value === password ? '' : 'Passwords do not match.';
    }
  };

  const updateField = (field: FieldName, value: string, update: (next: string) => void) => {
    update(value);
    setSubmitMessage('');
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: getFieldError(field, value) || undefined }));
    }
    if (field === 'password' && confirmation && errors.confirmation) {
      setErrors((current) => ({
        ...current,
        confirmation: getFieldError('confirmation', confirmation) || undefined,
      }));
    }
  };

  const validateField = (field: FieldName, value: string) => {
    setErrors((current) => ({ ...current, [field]: getFieldError(field, value) || undefined }));
  };

  const handleSubmit = () => {
    const nextErrors: FieldErrors = {
      name: getFieldError('name', name) || undefined,
      email: getFieldError('email', email) || undefined,
      phone: getFieldError('phone', phone) || undefined,
      experience: getFieldError('experience', experience) || undefined,
      password: getFieldError('password', password) || undefined,
      confirmation: getFieldError('confirmation', confirmation) || undefined,
    };
    setErrors(nextErrors);
    setSubmitMessage('');
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }
    setSubmitMessage('Your details look good, but registration is not connected yet. Nothing was submitted or saved.');
  };

  return (
    <AuthCard>
      <View style={styles.tabs}>
        <Pressable accessibilityRole="button" onPress={onSignIn} style={styles.tab}>
          <Text style={styles.tabText}>Sign In</Text>
        </Pressable>
        <View style={[styles.tab, styles.activeTab]}>
          <Text style={styles.activeTabText}>Register</Text>
        </View>
      </View>

      <Text style={styles.title}>Employee registration</Text>
      <Text style={styles.description}>
        Submit your profile for Admin approval to unlock your assigned sales portal.
      </Text>

      <View style={styles.accountBox}>
        <View style={styles.accountMark}>
          <Text style={styles.accountMarkText}>P</Text>
        </View>
        <View style={styles.accountCopy}>
          <Text style={styles.accountTitle}>Plotline Account</Text>
          <Text style={styles.accountDescription}>
            Name, email, and phone number are required.
          </Text>
        </View>
      </View>

      <FormField
        label="Full name"
        onBlur={() => validateField('name', name)}
        onChangeText={(value) => updateField('name', value, setName)}
        placeholder="Your full name"
        required
        value={name}
        error={errors.name}
      />
      <FormField
        autoCapitalize="none"
        keyboardType="email-address"
        label="Gmail / Email"
        onBlur={() => validateField('email', email)}
        onChangeText={(value) => updateField('email', value, setEmail)}
        placeholder="name@gmail.com"
        required
        value={email}
        error={errors.email}
      />
      <FormField
        keyboardType="phone-pad"
        label="Phone number"
        onBlur={() => validateField('phone', phone)}
        onChangeText={(value) => updateField('phone', value, setPhone)}
        placeholder="+1 512 555 0149"
        required
        value={phone}
        error={errors.phone}
      />

      <View style={styles.verificationBox}>
        <Text style={styles.verificationTitle}>Email verification</Text>
        <Text style={styles.verificationCopy}>
          Code delivery and verification will be added when the API is available.
        </Text>
      </View>

      <FormField label="Employee ID (optional)" onChangeText={setEmployeeId} placeholder="PLT-0" value={employeeId} />
      <FormField label="Designation (optional)" onChangeText={setDesignation} placeholder="Property Advisor" value={designation} />
      <FormField label="Branch (optional)" onChangeText={setBranch} placeholder="North Austin" value={branch} />
      <FormField label="Department (optional)" onChangeText={setDepartment} placeholder="Residential Land Sales" value={department} />
      <FormField
        keyboardType="number-pad"
        label="Years experience (optional)"
        onBlur={() => validateField('experience', experience)}
        onChangeText={(value) => updateField('experience', value, setExperience)}
        placeholder="3"
        value={experience}
        error={errors.experience}
      />
      <FormField
        label="Password"
        onBlur={() => validateField('password', password)}
        onChangeText={(value) => updateField('password', value, setPassword)}
        placeholder="Min. 6 characters"
        required
        secureToggle
        value={password}
        error={errors.password}
      />
      <FormField
        label="Confirm password"
        onBlur={() => validateField('confirmation', confirmation)}
        onChangeText={(value) => updateField('confirmation', value, setConfirmation)}
        placeholder="Repeat password"
        required
        secureToggle
        value={confirmation}
        error={errors.confirmation}
      />

      <Text style={styles.pendingNote}>
        Accounts start as Pending Approval until verified by your branch Admin.
      </Text>
      <PrimaryButton label="Submit for Approval" onPress={handleSubmit} />
      {submitMessage ? <Text style={styles.submitMessage}>{submitMessage}</Text> : null}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>
      <GoogleButton label="Sign up with Google" onPress={onGoogleSignUp} />
      <Text style={styles.demoNotice}>
        Demo mode: Google sign-up and employee account creation are not connected yet.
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
    marginBottom: 18,
    marginTop: 6,
  },
  accountBox: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
    padding: 13,
  },
  accountMark: {
    alignItems: 'center',
    backgroundColor: colors.green,
    borderRadius: 22,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  accountMarkText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
  },
  accountCopy: {
    flex: 1,
  },
  accountTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  accountDescription: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  verificationBox: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    padding: 13,
  },
  verificationTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  verificationCopy: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  pendingNote: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 14,
    padding: 12,
  },
  demoNotice: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 14,
  },
  submitMessage: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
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
