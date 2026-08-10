import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import PaymentLogos from "@/components/PaymentLogos";
import WalletCompat from "@/components/WalletCompat";
import Backers from "@/components/Backers";
import FeaturesIntro from "@/components/FeaturesIntro";
import FeatureGrid from "@/components/FeatureGrid";
import Rewards from "@/components/Rewards";
import Premium from "@/components/Premium";
import CTA from "@/components/CTA";
import Footer from "@/components/Footer";
import ScrollTopButton from "@/components/ScrollTopButton";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <PaymentLogos />
        <WalletCompat />
        <Backers />
        <FeaturesIntro />
        <FeatureGrid />
        <Rewards />
        <Premium />
        <CTA />
      </main>
      <Footer />
      <ScrollTopButton />
    </>
  );
}
