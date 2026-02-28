"use client";

import { useEffect, useState } from "react";
import { Card, Carousel } from "@/components/projects/apple-cards-carousel";
import { buildProjectCards, CMSProject } from "@/components/projects/Data";

export default function AllProjects() {
  const [projects, setProjects] = useState<CMSProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/cms/public");
        if (!res.ok) {
          throw new Error("Failed to load projects");
        }
        const json = await res.json();
        setProjects(json.projects || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load projects");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const cards = buildProjectCards(projects).map((card, index) => (
    <Card key={card.title + index} card={card} index={index} layout={true} />
  ));

  return (
    <div className="w-full h-full pt-8">
      <h2 className="max-w-7xl mx-auto text-xl md:text-3xl font-bold text-neutral-800 dark:text-neutral-200 font-sans">
        My Projects
      </h2>
      {loading && (
        <p className="mt-4 text-sm text-muted-foreground px-2">
          Loading projects…
        </p>
      )}
      {error && !loading && (
        <p className="mt-4 text-sm text-muted-foreground px-2">
          Couldn&apos;t load projects.
        </p>
      )}
      {!loading && !error && projects.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground px-2">
          இன்னும் projects adminல add பண்ணல.
        </p>
      )}
      {!loading && !error && projects.length > 0 && <Carousel items={cards} />}
    </div>
  );
}
