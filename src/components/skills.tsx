'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { Code } from 'lucide-react';

const Skills = () => {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [skills, setSkills] = React.useState<
    { id: string; name: string; description?: string }[]
  >([]);

  React.useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/cms/public');
        if (!res.ok) {
          throw new Error('Failed to load skills');
        }
        const json = await res.json();
        setSkills(json.skills || []);
      } catch (err) {
        console.error(err);
        setError('Failed to load skills');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Animation variants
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
      transition: { duration: 0.5, ease: [0.19, 1, 0.22, 1] },
    },
  };

  const badgeVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  return (
    <motion.div
      initial={{ scale: 0.98, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.19, 1, 0.22, 1] }}
      className="mx-auto w-full max-w-5xl rounded-4xl"
    >
      <Card className="w-full border-none px-0 pb-12 shadow-none">
        <CardHeader className="px-0 pb-1">
          <CardTitle className="text-primary px-0 text-4xl font-bold">
            Skills & Expertise
          </CardTitle>
        </CardHeader>

        <CardContent className="px-0">
          {loading && (
            <p className="text-sm text-muted-foreground">Loading skills…</p>
          )}
          {error && !loading && (
            <p className="text-sm text-muted-foreground">
              Couldn&apos;t load skills.
            </p>
          )}
          <motion.div
            className="space-y-8 px-0"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {!loading &&
              !error &&
              skills.length > 0 &&
              skills.map((skill, index) => (
              <motion.div
                key={index}
                className="space-y-3 px-0"
                variants={itemVariants}
              >
                <div className="flex items-center gap-2">
                  <h3 className="text-accent-foreground text-lg font-semibold">
                    {skill.name}
                  </h3>
                </div>

                <motion.div
                  className="flex flex-wrap gap-2"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  <motion.div
                    variants={badgeVariants}
                    whileHover={{
                      scale: 1.04,
                      transition: { duration: 0.2 },
                    }}
                  >
                    <Badge className="border px-3 py-1.5 font-normal">
                      {skill.description || 'Skill configured without details.'}
                    </Badge>
                  </motion.div>
                </motion.div>
              </motion.div>
            ))}
            {!loading && !error && skills.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Skills இன்னும் admin pageல set பண்ணல.
              </p>
            )}
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default Skills;
