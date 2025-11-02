import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => setLocation("/")}
          className="mb-6"
          data-testid="button-back-home"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">Privacy Policy</CardTitle>
            <p className="text-sm text-muted-foreground">Last Updated: November 2, 2024</p>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">1. Introduction</h2>
              <p>
                Lovebirds ("we", "our", or "us") respects your privacy and is committed to protecting your personal 
                data. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when 
                you use our service.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">2. Information We Collect</h2>
              
              <h3 className="font-semibold mt-4 mb-2">2.1 Information You Provide</h3>
              <ul className="list-disc pl-6 mt-2">
                <li><strong>Account Information:</strong> Email address, name, and authentication credentials</li>
                <li><strong>Profile Information:</strong> Preferences, quiz responses, and profile settings</li>
                <li><strong>Payment Information:</strong> Credit card details (processed securely by Stripe)</li>
                <li><strong>User Content:</strong> Reviews, suggestions, wishlist notes, and other submitted content</li>
                <li><strong>Communication Data:</strong> Messages sent through our AI chatbot or support channels</li>
              </ul>

              <h3 className="font-semibold mt-4 mb-2">2.2 Information Collected Automatically</h3>
              <ul className="list-disc pl-6 mt-2">
                <li><strong>Usage Data:</strong> Pages viewed, features used, time spent on the Service</li>
                <li><strong>Device Information:</strong> Browser type, operating system, device identifiers</li>
                <li><strong>Location Data:</strong> Approximate location based on IP address</li>
                <li><strong>Cookies and Tracking:</strong> Session cookies, analytics cookies, and similar technologies</li>
                <li><strong>Log Data:</strong> IP addresses, access times, and error logs</li>
              </ul>

              <h3 className="font-semibold mt-4 mb-2">2.3 Information from Third Parties</h3>
              <ul className="list-disc pl-6 mt-2">
                <li><strong>Replit Auth:</strong> Basic profile information from your Replit account</li>
                <li><strong>Payment Processors:</strong> Transaction confirmation from Stripe</li>
                <li><strong>Social Media:</strong> Information when you share content on social platforms</li>
              </ul>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">3. How We Use Your Information</h2>
              <p>We use your information for the following purposes:</p>
              <ul className="list-disc pl-6 mt-2">
                <li><strong>Service Delivery:</strong> Provide, maintain, and improve the Service</li>
                <li><strong>Personalization:</strong> Customize recommendations and content based on your preferences</li>
                <li><strong>Transactions:</strong> Process payments and manage bookings</li>
                <li><strong>Communication:</strong> Send booking confirmations, updates, and notifications</li>
                <li><strong>Gamification:</strong> Track points, badges, streaks, and challenges</li>
                <li><strong>AI Features:</strong> Power chatbot responses and personalized recommendations</li>
                <li><strong>Analytics:</strong> Understand usage patterns and improve user experience</li>
                <li><strong>Security:</strong> Detect and prevent fraud, abuse, and security incidents</li>
                <li><strong>Legal Compliance:</strong> Comply with legal obligations and enforce our Terms</li>
                <li><strong>Marketing:</strong> Send promotional emails (with your consent)</li>
              </ul>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">4. Information Sharing and Disclosure</h2>
              
              <h3 className="font-semibold mt-4 mb-2">4.1 With Your Consent</h3>
              <p>
                We may share your information when you explicitly consent, such as when sharing your wishlist or 
                posting public reviews.
              </p>

              <h3 className="font-semibold mt-4 mb-2">4.2 Service Providers</h3>
              <p>We share information with trusted third-party service providers:</p>
              <ul className="list-disc pl-6 mt-2">
                <li><strong>Stripe:</strong> Payment processing and fraud prevention</li>
                <li><strong>OpenAI:</strong> AI chatbot and content generation (anonymized where possible)</li>
                <li><strong>Google Analytics:</strong> Usage analytics and reporting</li>
                <li><strong>Neon:</strong> Database hosting and management</li>
                <li><strong>Replit:</strong> Authentication and infrastructure</li>
              </ul>

              <h3 className="font-semibold mt-4 mb-2">4.3 Business Partners</h3>
              <p>
                When you book activities or use promo codes, we share necessary information with business partners 
                to fulfill your booking (name, email, booking details).
              </p>

              <h3 className="font-semibold mt-4 mb-2">4.4 Legal Requirements</h3>
              <p>We may disclose information if required by law or to:</p>
              <ul className="list-disc pl-6 mt-2">
                <li>Comply with legal process or government requests</li>
                <li>Enforce our Terms of Service</li>
                <li>Protect rights, property, or safety of Lovebirds, users, or the public</li>
                <li>Investigate fraud or security issues</li>
              </ul>

              <h3 className="font-semibold mt-4 mb-2">4.5 Business Transfers</h3>
              <p>
                If Lovebirds is involved in a merger, acquisition, or sale of assets, your information may be 
                transferred. We will notify you before your information becomes subject to a different privacy policy.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">5. Data Retention</h2>
              <p>
                We retain your information for as long as your account is active or as needed to provide services. 
                When you delete your account, we will delete or anonymize your personal information, except where 
                retention is required by law or for legitimate business purposes (e.g., fraud prevention, financial 
                records).
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">6. Data Security</h2>
              <p>
                We implement industry-standard security measures to protect your information:
              </p>
              <ul className="list-disc pl-6 mt-2">
                <li>Encryption of data in transit (HTTPS/TLS)</li>
                <li>Encryption of sensitive data at rest</li>
                <li>Regular security audits and updates</li>
                <li>Access controls and authentication requirements</li>
                <li>Secure payment processing through PCI-compliant providers</li>
              </ul>
              <p className="mt-3">
                However, no method of transmission over the Internet is 100% secure. We cannot guarantee absolute 
                security of your information.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">7. Your Rights and Choices</h2>
              
              <h3 className="font-semibold mt-4 mb-2">7.1 Access and Update</h3>
              <p>
                You can access and update your account information at any time through your profile settings.
              </p>

              <h3 className="font-semibold mt-4 mb-2">7.2 Delete Account</h3>
              <p>
                You may delete your account at any time. Contact us at privacy@lovebirds.agency to request 
                account deletion.
              </p>

              <h3 className="font-semibold mt-4 mb-2">7.3 Marketing Communications</h3>
              <p>
                You can opt out of marketing emails by clicking "unsubscribe" in any promotional email or updating 
                your notification preferences.
              </p>

              <h3 className="font-semibold mt-4 mb-2">7.4 Cookies</h3>
              <p>
                You can control cookies through your browser settings. Note that disabling cookies may limit 
                functionality of the Service.
              </p>

              <h3 className="font-semibold mt-4 mb-2">7.5 Do Not Track</h3>
              <p>
                Our Service does not currently respond to "Do Not Track" signals, but we honor the privacy choices 
                you make in your account settings.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">8. Children's Privacy</h2>
              <p>
                Our Service is not intended for children under 13 years of age. We do not knowingly collect personal 
                information from children under 13. If you become aware that a child has provided us with personal 
                information, please contact us and we will delete it.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">9. International Data Transfers</h2>
              <p>
                Your information may be transferred to and processed in countries other than your country of residence. 
                These countries may have data protection laws different from your jurisdiction. By using the Service, 
                you consent to such transfers.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">10. California Privacy Rights (CCPA)</h2>
              <p>California residents have additional rights under the California Consumer Privacy Act:</p>
              <ul className="list-disc pl-6 mt-2">
                <li>Right to know what personal information is collected</li>
                <li>Right to know whether personal information is sold or disclosed</li>
                <li>Right to say no to the sale of personal information</li>
                <li>Right to access personal information</li>
                <li>Right to delete personal information</li>
                <li>Right to equal service and price</li>
              </ul>
              <p className="mt-3">
                Note: We do not sell personal information. To exercise these rights, contact privacy@lovebirds.agency.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">11. European Privacy Rights (GDPR)</h2>
              <p>If you are in the European Economic Area, you have rights under GDPR including:</p>
              <ul className="list-disc pl-6 mt-2">
                <li>Right of access to your personal data</li>
                <li>Right to rectification of inaccurate data</li>
                <li>Right to erasure ("right to be forgotten")</li>
                <li>Right to restriction of processing</li>
                <li>Right to data portability</li>
                <li>Right to object to processing</li>
                <li>Rights related to automated decision-making</li>
              </ul>
              <p className="mt-3">To exercise these rights, contact privacy@lovebirds.agency.</p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">12. Changes to Privacy Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of material changes by 
                email or through a notice on the Service. The "Last Updated" date at the top indicates when the 
                policy was last revised.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">13. Contact Us</h2>
              <p>
                If you have questions about this Privacy Policy or our privacy practices, please contact us:
              </p>
              <p className="mt-2">
                Email: privacy@lovebirds.agency<br />
                Data Protection Officer: dpo@lovebirds.agency<br />
                Website: lovebirds.agency
              </p>
            </section>

            <div className="mt-8 p-4 bg-muted rounded-md">
              <p className="text-sm">
                By using Lovebirds, you acknowledge that you have read and understood this Privacy Policy and 
                consent to the collection, use, and disclosure of your information as described herein.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}