import { notFound } from "next/navigation";
import { ImdPuneCaseStudy } from "@/sections/work/ImdPuneCaseStudy";
import { SwaNeetiCaseStudy } from "@/sections/work/SwaNeetiCaseStudy";
import { WindyCaseStudy } from "@/sections/work/WindyCaseStudy";
import { SpenzaCaseStudy } from "@/sections/work/SpenzaCaseStudy";
import { projects } from "@/lib/profile";
import { portfolioName, sharingMetadata } from "@/lib/sharing";

const caseStudies = {
  imdpune: ImdPuneCaseStudy,
  swaneeti: SwaNeetiCaseStudy,
  windy: WindyCaseStudy,
  spenza: SpenzaCaseStudy,
};

type ProjectRoute = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(caseStudies).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: ProjectRoute) {
  const { slug } = await params;
  const project = projects.find(item => item.slug === slug);
  if (!project || !Object.hasOwn(caseStudies, slug)) return {};

  return sharingMetadata({
    title: project.title + " — " + portfolioName,
    description: project.description,
    pathname: "/work/" + slug,
    artwork: slug,
    alt: project.title + " case-study poster featuring the project’s technical overview.",
  });
}

export default async function ProjectDetail({ params }: ProjectRoute) {
  const { slug } = await params;
  if (!Object.hasOwn(caseStudies,slug)) notFound();
  const CaseStudy = caseStudies[slug as keyof typeof caseStudies];
  return <CaseStudy />;
}
