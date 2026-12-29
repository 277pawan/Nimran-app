import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CircleAlert } from 'lucide-react-native';
import { AuthCard } from '../../../components/AuthCard';
import { FormField } from '../../../components/FormField';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { colors } from '../../../theme';
import { registerEmployee, requestEmailVerification, verifyEmailOtp } from '../../../api/authApi';
import { isValidEmail } from '../authUtils';

type RegisterScreenProps = {
  onSignIn: () => void;
};

type FieldName =
  | 'name'
  | 'email'
  | 'phone'
  | 'experience'
  | 'password'
  | 'confirmation';

type FieldErrors = Partial<Record<FieldName, string>>;

export function RegisterScreen({ onSignIn }: RegisterScreenProps) {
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
  const [otp, setOtp] = useState('');
  const [emailVerificationToken, setEmailVerificationToken] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitMessage, setSubmitMessage] = useState('');
  const [requestError, setRequestError] = useState('');
  const [verificationError, setVerificationError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    if (resendCooldown === 0) return;
    const timer = setTimeout(() => setResendCooldown((remaining) => remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const getFieldError = (field: FieldName, value: string) => {
    switch (field) {
      case 'name':
        return value.trim() ? '' : 'Enter your full name.';
      case 'email':
        return isValidEmail(value) ? '' : 'Enter a valid email address.';
      case 'phone':
        return !value.trim() || value.replace(/\D/g, '').length >= 7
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
    setRequestError('');
    if (field === 'email') setVerificationError('');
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

  const handleRequestOtp = async () => {
    const emailError = getFieldError('email', email);
    setErrors((current) => ({ ...current, email: emailError || undefined }));
    if (emailError) return;

    setIsSubmitting(true);
    setRequestError('');
    setVerificationError('');
    setSubmitMessage('');
    try {
      await requestEmailVerification(email.trim());
      setOtpRequested(true);
      setOtp('');
      setResendCooldown(60);
      setSubmitMessage('Verification code sent. Check your email.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not send the verification code.';
      setVerificationError(
        /email.*already\s+(?:register(?:ed)?|exist(?:s)?)|already\s+(?:register(?:ed)?|exist(?:s)?).*email/i.test(message)
          ? 'This email is already registered. Sign in or try another email.'
          : message,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setVerificationError('Enter the 6-digit code from your email.');
      return;
    }
    setIsSubmitting(true);
    setVerificationError('');
    try {
      const token = await verifyEmailOtp(email.trim(), otp);
      setEmailVerificationToken(token);
      setSubmitMessage('Email verified. Complete your profile to register.');
    } catch (error) {
      setVerificationError(error instanceof Error ? error.message : 'Could not verify the code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeEmail = () => {
    setOtpRequested(false);
    setEmailVerificationToken('');
    setOtp('');
    setResendCooldown(0);
    setVerificationError('');
    setRequestError('');
    setSubmitMessage('');
  };

  const handleSubmit = async () => {
    if (!emailVerificationToken) {
      setRequestError('Verify your email before creating your account.');
      return;
    }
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
    setRequestError('');
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }
    setIsSubmitting(true);
    try {
      await registerEmployee({
        fullName: name.trim(),
        email: email.trim(),
        emailVerificationToken,
        password,
        phoneNumber: phone.trim(),
        employeeId: employeeId.trim(),
        designation: designation.trim(),
        branch: branch.trim(),
        department: department.trim(),
        experience: experience.trim(),
      });
      setRegistered(true);
      setSubmitMessage('Your account was submitted for admin approval.');
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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
            Verify your email, then submit your employee profile for approval.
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
        editable={!otpRequested && !emailVerificationToken}
        placeholder="name@gmail.com"
        required
        value={email}
        error={errors.email}
      />
      <FormField
        keyboardType="phone-pad"
        label="Phone number (optional)"
        onBlur={() => validateField('phone', phone)}
        onChangeText={(value) => updateField('phone', value, setPhone)}
        placeholder="+1 512 555 0149"
        value={phone}
        error={errors.phone}
      />

      <View style={styles.verificationBox}>
        <Text style={styles.verificationTitle}>Email verification</Text>
        <Text style={styles.verificationCopy}>
          {emailVerificationToken
            ? 'Your email address is verified.'
            : 'Verify your email address before submitting your profile.'}
        </Text>
        {!emailVerificationToken ? (
          <>
            {otpRequested ? (
              <>
                <FormField
                  keyboardType="number-pad"
                  label="6-digit verification code"
                  maxLength={6}
                  onChangeText={(value) => {
                    setOtp(value.replace(/\D/g, ''));
                    setVerificationError('');
                  }}
                  placeholder="Enter code"
                  value={otp}
                />
                <View style={styles.verificationActions}>
                  <PrimaryButton
                    disabled={isSubmitting}
                    label={isSubmitting ? 'Verifying...' : 'Verify email'}
                    onPress={handleVerifyOtp}
                  />
                  <PrimaryButton
                    disabled={isSubmitting || resendCooldown > 0}
                    label={resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
                    onPress={handleRequestOtp}
                  />
                </View>
              </>
            ) : (
              <PrimaryButton
                disabled={isSubmitting}
                label={isSubmitting ? 'Sending code...' : 'Send verification code'}
                onPress={handleRequestOtp}
              />
            )}
          </>
        ) : null}
        {verificationError ? (
          <View style={styles.verificationError}>
            <CircleAlert color={colors.error} size={16} strokeWidth={1.8} />
            <Text accessibilityRole="alert" style={styles.verificationErrorText}>
              {verificationError}
            </Text>
          </View>
        ) : null}
        {otpRequested || emailVerificationToken ? (
          <Pressable accessibilityRole="button" onPress={handleChangeEmail} style={styles.changeEmailButton}>
            <Text style={styles.changeEmailText}>
              {emailVerificationToken ? 'Verify a different email' : 'Change email'}
            </Text>
          </Pressable>
        ) : null}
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
      <PrimaryButton
        disabled={isSubmitting || registered || !emailVerificationToken}
        label={
          registered
            ? 'Account submitted'
            : isSubmitting
              ? 'Submitting...'
              : 'Submit for Approval'
        }
        onPress={handleSubmit}
      />
      {requestError ? <Text accessibilityRole="alert" style={styles.requestError}>{requestError}</Text> : null}
      {submitMessage ? <Text style={styles.submitMessage}>{submitMessage}</Text> : null}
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
  verificationActions: {
    gap: 10,
  },
  verificationError: {
    alignItems: 'flex-start',
    backgroundColor: '#FEF3F2',
    borderColor: '#FECDCA',
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  verificationErrorText: {
    color: colors.error,
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  changeEmailButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingVertical: 4,
  },
  changeEmailText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '600',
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
  requestError: {
    color: colors.error,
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
});
