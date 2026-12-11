import Hero from "@/components/Hero";
import Services from "@/components/Services";
import Work from "@/components/Work";
import Packages from "@/components/Packages";
import About from "@/components/About";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function Home() {
  return (
    <main>
      <Hero />
      <Services />
      <Work />
      <Packages />
      <About />
      <Contact />
      <Footer />
      <Navbar />
    </main>
  );
}