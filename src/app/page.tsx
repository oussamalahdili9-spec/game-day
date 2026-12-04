import { FAQ } from "@/components/home/FAQ";
import { FinalCta } from "@/components/home/FinalCta";
import { GameModes } from "@/components/home/GameModes";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Library } from "@/components/home/Library";
import { Pricing } from "@/components/home/Pricing";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <GameModes />
        <HowItWorks />
        <Library />
        <Pricing />
        <FAQ />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
