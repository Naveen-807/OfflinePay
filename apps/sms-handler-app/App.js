import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import SmsAndroid from 'react-native-get-sms-android';
import axios from 'axios';

const BACKEND_URL = 'http://YOUR_SERVER_IP:3000';

export default function App() {
  useEffect(() => {
    // Listen for incoming SMS
    const filter = {
      box: 'inbox',
      indexFrom: 0,
      maxCount: 1,
    };

    const interval = setInterval(() => {
      SmsAndroid.list(
        JSON.stringify(filter),
        (fail) => console.log('Failed to read SMS:', fail),
        async (count, smsList) => {
          const sms = JSON.parse(smsList)[0];
          
          if (sms && !sms.read) {
            await handleIncomingSms(sms.address, sms.body);
            
            // Mark as read
            SmsAndroid.delete(sms._id);
          }
        }
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  async function handleIncomingSms(from, body) {
    try {
      const response = await axios.post(`${BACKEND_URL}/sms`, {
        from,
        body,
      });

      const { reply } = response.data;
      
      // Send reply SMS
      SmsAndroid.autoSend(
        from,
        reply,
        (fail) => console.log('Failed to send:', fail),
        (success) => console.log('SMS sent:', success)
      );
    } catch (error) {
      console.error('Error processing SMS:', error);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>KRED SMS Handler</Text>
      <Text style={styles.subtitle}>Running in background...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
});
