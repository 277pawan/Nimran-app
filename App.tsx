import { StatusBar } from 'expo-status-bar';
import { AuthFlow } from './src/features/auth/AuthFlow';

export default function App() {
  return (
    <>
      <StatusBar style="dark" />
      <AuthFlow />
    </>
  );
}
