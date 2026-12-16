import { Hero } from "@/components/home/hero";
import {
  Brands,
  FeaturedServices,
  FinalCta,
  HomeFaq,
  StudioAndHowItWorks,
  Testimonials,
} from "@/components/home/sections";

/** Landing page: follows design/stitch/framecraft_landing_page section by section. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedServices />
      <StudioAndHowItWorks />
      <Testimonials />
      <Brands />
      <HomeFaq />
      <FinalCta />
    </>
  );
}
