import { cn } from "cn";
import Link from "next/link";
import {
  FaTelegram,
  FaYoutube,
  FaTwitter,
  FaGithub,
  FaDiscord,
  FaLinkedin,
} from "react-icons/fa";

import { buttonVariants } from "../ui/button";
import Logo from "../ui/logo";
import { Section, SectionHeader } from "../ui/section";
import { Separator } from "../ui/separator";

const socials = [
  { icon: FaTelegram, url: "https://t.me/mkn0021", name: "Telegram" },
  { icon: FaYoutube, url: "https://youtube.com/@mkn0021", name: "YouTube" },
  { icon: FaTwitter, url: "https://x.com/mkn0021", name: "X" },
  { icon: FaGithub, url: "https://github.com/mkn0021", name: "GitHub" },
  {
    icon: FaDiscord,
    url: "https://discord.com/users/mkn0021",
    name: "Discord",
  },
  {
    icon: FaLinkedin,
    url: "https://linkedin.com/in/mkn0021",
    name: "LinkedIn",
  },
];

export function Footer() {
  return (
    <footer className="dark relative rounded-t-3xl bg-black">
      <Section
        as="div"
        className="flex w-full flex-col py-16 pb-10 sm:flex-row sm:items-center sm:justify-between sm:py-20"
      >
        <SectionHeader className="mb-6 text-center sm:mb-0 sm:text-left sm:text-3xl">
          Ready to get started?
        </SectionHeader>

        <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-start">
          <Link
            className={cn(
              buttonVariants({ variant: "default" }),
              "w-full sm:w-auto"
            )}
            href="/login?mode=signup"
          >
            Sign up
          </Link>
          <Link
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full sm:w-auto"
            )}
            href="/verify"
          >
            Verify Document
          </Link>
        </div>
      </Section>

      <Separator />

      <Section
        as="div"
        className="flex w-full flex-row items-center justify-between pt-10 sm:gap-6"
      >
        <Logo className="hidden text-white sm:block" />

        <div className="flex w-full justify-center gap-4 sm:w-auto sm:justify-end">
          {socials.map(({ icon: Icon, url, name }) => (
            <Link
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={name}
              className="rounded-md p-1 opacity-80 transition-opacity hover:opacity-100"
            >
              <Icon size={28} color="white" />
            </Link>
          ))}
        </div>
      </Section>

      <p className="absolute bottom-0 w-full pb-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Blockchain-Based Document Verification
      </p>
    </footer>
  );
}
