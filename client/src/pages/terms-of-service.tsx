import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function TermsOfService() {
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
            <CardTitle className="text-3xl">Terms of Service</CardTitle>
            <p className="text-sm text-muted-foreground">Last Updated: November 2, 2024</p>
          </CardHeader>
          <CardContent className="prose prose-sm max-w-none">
            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing or using Lovebirds ("the Service"), you agree to be bound by these Terms of Service ("Terms"). 
                If you do not agree to these Terms, please do not use the Service.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">2. Description of Service</h2>
              <p>
                Lovebirds is a date night discovery platform that helps users find, plan, and book romantic activities. 
                The Service includes:
              </p>
              <ul className="list-disc pl-6 mt-2">
                <li>Activity browsing and discovery features</li>
                <li>Booking and payment processing for paid activities and packages</li>
                <li>Premium subscription services ($9.99/month)</li>
                <li>Gamification features including points, badges, streaks, and challenges</li>
                <li>AI-powered chatbot and recommendation systems</li>
                <li>Partner business listings and promotional services</li>
                <li>User-generated content including reviews and suggestions</li>
              </ul>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">3. User Accounts</h2>
              <h3 className="font-semibold mt-4 mb-2">3.1 Account Creation</h3>
              <p>
                You must create an account to use certain features of the Service. You agree to provide accurate, 
                current, and complete information during registration and to update such information to keep it accurate.
              </p>
              <h3 className="font-semibold mt-4 mb-2">3.2 Account Security</h3>
              <p>
                You are responsible for maintaining the confidentiality of your account credentials and for all 
                activities that occur under your account.
              </p>
              <h3 className="font-semibold mt-4 mb-2">3.3 Account Termination</h3>
              <p>
                We reserve the right to suspend or terminate your account at any time for violations of these Terms 
                or for any other reason at our discretion.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">4. Payments and Subscriptions</h2>
              <h3 className="font-semibold mt-4 mb-2">4.1 Paid Activities</h3>
              <p>
                Certain activities and packages are available for purchase. All prices are in USD and are subject 
                to change. Payments are processed securely through Stripe.
              </p>
              <h3 className="font-semibold mt-4 mb-2">4.2 Premium Subscription</h3>
              <p>
                Premium subscriptions are billed at $9.99/month and automatically renew unless cancelled. You may 
                cancel your subscription at any time from your account settings. Cancellation takes effect at the 
                end of the current billing period.
              </p>
              <h3 className="font-semibold mt-4 mb-2">4.3 Refund Policy</h3>
              <p>
                Refunds for activity bookings are subject to the policies of individual business partners. Premium 
                subscription fees are non-refundable except where required by law.
              </p>
              <h3 className="font-semibold mt-4 mb-2">4.4 Promo Codes</h3>
              <p>
                Promo codes may be provided by business partners for discounts. Codes may have expiration dates and 
                usage restrictions. Fraudulent use of promo codes may result in account termination.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">5. User Content</h2>
              <h3 className="font-semibold mt-4 mb-2">5.1 Content Submission</h3>
              <p>
                You may submit reviews, suggestions, and other content ("User Content") through the Service. You 
                retain ownership of your User Content but grant Lovebirds a worldwide, non-exclusive, royalty-free 
                license to use, display, and distribute your User Content.
              </p>
              <h3 className="font-semibold mt-4 mb-2">5.2 Content Standards</h3>
              <p>You agree that your User Content will not:</p>
              <ul className="list-disc pl-6 mt-2">
                <li>Contain false, misleading, or fraudulent information</li>
                <li>Violate any third-party rights including intellectual property rights</li>
                <li>Contain hate speech, harassment, or discriminatory content</li>
                <li>Contain malware, viruses, or other harmful code</li>
                <li>Violate any applicable laws or regulations</li>
              </ul>
              <h3 className="font-semibold mt-4 mb-2">5.3 Content Moderation</h3>
              <p>
                We reserve the right to review, modify, or remove any User Content at our discretion. We may use 
                automated tools and AI to moderate content.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">6. Partner Program</h2>
              <h3 className="font-semibold mt-4 mb-2">6.1 Partner Accounts</h3>
              <p>
                Business partners must enter into a separate partnership agreement. Partnership tiers include 
                Starter Partner ($99/month), Growth Spotlight ($249/month), Premium Featured (custom pricing), 
                and Revenue Share (commission-based).
              </p>
              <h3 className="font-semibold mt-4 mb-2">6.2 Commission and Revenue</h3>
              <p>
                Commission rates vary by partnership tier and are specified in the partnership agreement. Partners 
                receive monthly reports of transactions attributed to their promo codes.
              </p>
              <h3 className="font-semibold mt-4 mb-2">6.3 Partner Obligations</h3>
              <p>
                Partners agree to provide accurate business information, honor bookings made through the platform, 
                and comply with applicable laws and regulations.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">7. Gamification and Rewards</h2>
              <p>
                Points, badges, streaks, and other gamification elements have no monetary value and cannot be 
                exchanged for cash. We reserve the right to modify or discontinue the rewards program at any time.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">8. Intellectual Property</h2>
              <p>
                The Service and its original content, features, and functionality are owned by Lovebirds and are 
                protected by international copyright, trademark, patent, trade secret, and other intellectual 
                property laws.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">9. Third-Party Services</h2>
              <p>
                The Service integrates with third-party services including Stripe for payments, OpenAI for AI 
                features, and various activity providers. Your use of these services is subject to their respective 
                terms and conditions.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">10. Disclaimers</h2>
              <p>
                THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS 
                OR IMPLIED. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, SECURE, OR ERROR-FREE.
              </p>
              <p className="mt-3">
                We are not responsible for the quality, safety, or legality of activities listed on the platform. 
                Users participate in activities at their own risk.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">11. Limitation of Liability</h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, LOVEBIRDS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, 
                SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">12. Indemnification</h2>
              <p>
                You agree to indemnify and hold Lovebirds harmless from any claims, damages, losses, liabilities, 
                and expenses arising from your use of the Service or violation of these Terms.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">13. Changes to Terms</h2>
              <p>
                We reserve the right to modify these Terms at any time. We will notify users of material changes 
                via email or through the Service. Continued use of the Service after changes constitutes acceptance 
                of the new Terms.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">14. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with the laws of the United States, 
                without regard to its conflict of law provisions.
              </p>
            </section>

            <section className="mb-6">
              <h2 className="text-xl font-semibold mb-3">15. Contact Information</h2>
              <p>
                If you have any questions about these Terms, please contact us at:
              </p>
              <p className="mt-2">
                Email: legal@lovebirds.agency<br />
                Website: lovebirds.agency
              </p>
            </section>

            <div className="mt-8 p-4 bg-muted rounded-md">
              <p className="text-sm">
                By using Lovebirds, you acknowledge that you have read, understood, and agree to be bound by 
                these Terms of Service.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}