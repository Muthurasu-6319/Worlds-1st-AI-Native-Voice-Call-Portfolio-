'use client';

import { motion } from 'framer-motion';
import { CalendarDays, Briefcase, MapPin } from 'lucide-react';
import React from 'react';

export function Experience() {
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [experience, setExperience] = React.useState<any[]>([]);

    React.useEffect(() => {
        async function load() {
            try {
                const res = await fetch('/api/cms/public');
                if (!res.ok) throw new Error('Failed to load experience');
                const json = await res.json();
                setExperience(json.experience || []);
            } catch (err) {
                console.error(err);
                setError('Failed to load experience');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    if (loading) return <div className="py-6 text-sm text-muted-foreground">Loading experience...</div>;

    if (experience.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-accent rounded-3xl p-8 text-center"
            >
                <p className="text-muted-foreground">My professional journey is documented in the bio. Feel free to ask me specifically about my roles!</p>
            </motion.div>
        );
    }

    return (
        <div className="space-y-6 py-6">
            {experience.map((exp, index) => (
                <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-accent rounded-2xl p-6 shadow-sm border border-border/50"
                >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-primary/10 p-2 rounded-lg text-primary">
                                <Briefcase size={20} />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold">{exp.title}</h3>
                                <p className="text-muted-foreground font-medium">{exp.company}</p>
                            </div>
                        </div>
                        <div className="flex flex-col items-start md:items-end gap-1 text-sm text-muted-foreground font-medium">
                            <div className="flex items-center gap-1">
                                <CalendarDays size={14} />
                                <span>{exp.period}</span>
                            </div>
                            {exp.location && (
                                <div className="flex items-center gap-1">
                                    <MapPin size={14} />
                                    <span>{exp.location}</span>
                                </div>
                            )}
                        </div>
                    </div>
                    <p className="text-foreground leading-relaxed whitespace-pre-line">
                        {exp.description}
                    </p>
                </motion.div>
            ))}
        </div>
    );
}

export default Experience;
