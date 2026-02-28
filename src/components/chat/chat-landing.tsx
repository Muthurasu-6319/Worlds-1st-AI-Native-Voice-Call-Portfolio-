'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Award, Code, Mail, MessageSquare, Phone } from 'lucide-react';

import Link from 'next/link';
import React from 'react';

interface ChatLandingProps {
  submitQuery: (query: string) => void;
  setIsCallMode?: (isCall: boolean) => void;
  hasReachedLimit?: boolean;
}


const ChatLanding: React.FC<ChatLandingProps> = ({
  submitQuery,
  setIsCallMode,
  hasReachedLimit = false,
}) => {
  const onVoiceCall = () => {
    if (setIsCallMode) {
      setIsCallMode(true);
    } else {
      window.location.href = '/chat?mode=call';
    }
  };


  // Suggested questions that the user can click on
  const suggestedQuestions = [
    {
      icon: <MessageSquare className="h-4 w-4" />,
      text: 'Who are you in one line?',
    },
    {
      icon: <Code className="h-4 w-4" />,
      text: 'What are your main projects?',
    },
    {
      icon: <Award className="h-4 w-4" />,
      text: 'Un tech stack enna?',
    },
    {
      icon: <Mail className="h-4 w-4" />,
      text: 'How to contact you?',
    },
  ];

  // Animation variants for staggered animation
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: [0.25, 0.1, 0.25, 1] as const,
      },
    },
  };

  return (
    <motion.div
      className="flex w-full flex-col items-center px-4 py-6"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="mt-8 flex w-full max-w-2xl flex-col gap-2">
        {suggestedQuestions.map((q, idx) => (
          <motion.button
            key={idx}
            variants={itemVariants}
            onClick={() => submitQuery(q.text)}
            disabled={hasReachedLimit}
            className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-all hover:bg-accent disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {q.icon}
              </div>
              <span className="text-sm font-medium">{q.text}</span>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </motion.button>
        ))}

        <motion.button
          variants={itemVariants}
          onClick={onVoiceCall}
          disabled={hasReachedLimit}
          className="flex items-center justify-between rounded-xl border border-green-500/30 bg-green-50/50 p-4 transition-all hover:bg-green-100 disabled:opacity-50 dark:bg-green-900/20 dark:hover:bg-green-900/40"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10 text-green-600">
              <Phone className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium">Start Voice Call</span>
          </div>
          <ArrowUpRight className="h-4 w-4 text-green-600" />
        </motion.button>
      </div>

    </motion.div>
  );
};

export default ChatLanding;
