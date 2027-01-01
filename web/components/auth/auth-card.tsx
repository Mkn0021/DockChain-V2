import { cn } from "cn";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}

export const AuthCard = ({
  title,
  description,
  children,
  className,
  footer,
}: AuthCardProps) => (
  <Card className={cn("w-full max-w-xl sm:px-8", className)}>
    <CardHeader className="text-center">
      <CardTitle className="text-xl">{title}</CardTitle>
      {description ? <CardDescription>{description}</CardDescription> : null}
    </CardHeader>
    <CardContent>{children}</CardContent>
    {footer ? (
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {footer}
      </CardFooter>
    ) : null}
  </Card>
);
