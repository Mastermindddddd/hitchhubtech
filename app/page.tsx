import Nav from '@/components/Nav';
import Hero from '@/components/Hero';
import Band from '@/components/Band';
import Projects from '@/components/Projects';
import Process from '@/components/Process';
import Footer from '@/components/Footer';

export default function Home() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />
        <Band />
        <Projects />
        <Process />
      </main>
      <Footer />
    </>
  );
}
