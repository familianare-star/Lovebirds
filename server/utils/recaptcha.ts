const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY || '6LcEhgQeAAAAAkIp1z4TlGeMye34nFYlMXzPgnK';

export async function verifyRecaptcha(token: string): Promise<boolean> {
  // If reCAPTCHA is disabled (no env key), skip verification
  if (!process.env.RECAPTCHA_SECRET_KEY) {
    console.log('⚠️ reCAPTCHA disabled - no RECAPTCHA_SECRET_KEY configured');
    return true;
  }

  if (!token) {
    return false;
  }

  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `secret=${RECAPTCHA_SECRET_KEY}&response=${token}`,
    });

    const data = await response.json();
    
    // For reCAPTCHA v3, check success and score (threshold 0.5)
    return data.success && data.score >= 0.5;
  } catch (error) {
    console.error('reCAPTCHA verification error:', error);
    return false;
  }
}
