import axios from 'axios';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5002/api/v1';

const advancedApi = axios.create({
  baseURL: `${API_BASE}/advanced`,
  timeout: 60000, // Longer timeout for video/audio
});

/**
 * Analyze Email for Phishing
 */
export const analyzeEmail = async (emailData) => {
  try {
    const response = await advancedApi.post('/analyze-email', emailData);
    return response.data;
  } catch (error) {
    console.error('Email analysis failed:', error);
    throw error;
  }
};

/**
 * Analyze Video for Deepfake
 */
export const analyzeVideo = async (videoUri) => {
  try {
    const formData = new FormData();
    formData.append('video', {
      uri: videoUri,
      type: 'video/mp4',
      name: 'recording.mp4'
    });

    const response = await advancedApi.post('/analyze-video', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  } catch (error) {
    console.error('Video analysis failed:', error);
    throw error;
  }
};

/**
 * Analyze Audio for Deepfake
 */
export const analyzeAudio = async (audioUri) => {
  try {
    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      type: 'audio/m4a',
      name: 'recording.m4a'
    });

    const response = await advancedApi.post('/analyze-audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  } catch (error) {
    console.error('Audio analysis failed:', error);
    throw error;
  }
};

/**
 * Analyze Chat Message (WhatsApp/Telegram)
 */
export const analyzeChat = async (chatData) => {
  try {
    const response = await advancedApi.post('/analyze-chat', chatData);
    return response.data;
  } catch (error) {
    console.error('Chat analysis failed:', error);
    throw error;
  }
};

export default {
  analyzeEmail,
  analyzeVideo,
  analyzeAudio,
  analyzeChat
};