import { Box } from "lucide-react";

const Header = () => (
  <header className="border-b border-border bg-card px-4 py-3">
    <div className="mx-auto flex w-[95%] items-center justify-between">
      <a href="/" className="flex items-center gap-2 no-underline">
        <Box className="h-7 w-7 text-primary" />
        <span className="text-lg font-semibold text-foreground">
          SkillBoost Academy
        </span>
      </a>
    </div>
  </header>
);

export default Header;
