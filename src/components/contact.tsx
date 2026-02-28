'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input-landing';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

type CMSContact = {
  email: string;
  github: string;
  linkedin: string;
  interviewEmail: string;
};

export function Contact() {
  const [contactInfo, setContactInfo] = useState<CMSContact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/cms/public');
        if (!res.ok) throw new Error('Failed to load contact');
        const json = await res.json();
        setContactInfo(json.contact);
      } catch (err) {
        console.error(err);
        setError('Failed to load contact details');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/contact/book-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to send');
      }
      setStatus('Interview request sent. நன்றி!');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err: any) {
      setStatus(err.message || 'Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto mt-8 w-full">
      <div className="bg-accent w-full overflow-hidden rounded-3xl px-6 py-8 font-sans sm:px-10 md:px-16 md:py-12">
        {/* Header Section */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-foreground text-3xl font-semibold md:text-4xl">
            Contacts
          </h2>
        </div>

        {/* Email Section */}
        <div className="mt-8 flex flex-col md:mt-10">
          {contactInfo && (
            <>
              <div
                className="group mb-5 cursor-pointer"
                onClick={() => openLink(`mailto:${contactInfo.email}`)}
              >
                <div className="flex items-center gap-1">
                  <span className="text-base font-medium text-blue-500 hover:underline sm:text-lg">
                    {contactInfo.email}
                  </span>
                  <ChevronRight className="h-5 w-5 text-blue-500 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-5 sm:gap-x-8">
                {contactInfo.github && (
                  <button
                    className="text-muted-foreground hover:text-foreground cursor-pointer text-sm transition-colors"
                    onClick={() => openLink(contactInfo.github)}
                    title="GitHub"
                  >
                    GitHub
                  </button>
                )}
                {contactInfo.linkedin && (
                  <button
                    className="text-muted-foreground hover:text-foreground cursor-pointer text-sm transition-colors"
                    onClick={() => openLink(contactInfo.linkedin)}
                    title="LinkedIn"
                  >
                    LinkedIn
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Interview booking form */}
        <div className="mt-10 border-t border-white/10 pt-6">
          <h3 className="mb-4 text-xl font-semibold text-foreground">
            Interview / Call book பண்ணலாமா?
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            உங்கள் பெயர், email, எதுக்காக பேசணும் (internship / job / freelance / collab) shortா எழுதுங்க. நான் mail மூலம் reply பண்ணுறேன்.
          </p>
          <form
            onSubmit={handleSubmit}
            className="grid gap-3 md:grid-cols-2"
          >
            <div className="space-y-3">
              <Input
                placeholder="பெயர் / Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-3">
              <Textarea
                rows={4}
                placeholder="Message (என்ன பற்றி பேசணும்? எந்த நாள் / எந்த time prefer?)"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
              <Button
                type="submit"
                disabled={submitting}
                className="w-full md:w-auto"
              >
                {submitting ? 'Sending…' : 'Send interview request'}
              </Button>
              {status && (
                <p className="text-xs text-muted-foreground">
                  {status}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Contact;
