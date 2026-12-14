/**
 * Componentes Base de UI (`src/components/ui/`).
 *
 * Responsabilidad (PGT-13 / PGT-2):
 *   Exponer los primitivos reutilizables instalados mediante `shadcn/ui`
 *   (Button, Card, Input, Label, Badge, Select, Dialog, Table, Tabs,
 *   Separator, Toaster y ThemeProvider).
 *
 * Regla arquitectónica:
 *   Componentes 100% presentacionales, sin llamadas a Prisma ni reglas de negocio.
 */

export { Badge, badgeVariants } from "./badge";
export { Button, buttonVariants } from "./button";
export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
export { Input } from "./input";
export { Label } from "./label";
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "./select";
export { Separator } from "./separator";
export { Toaster } from "./sonner";
export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
export { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
export { ThemeProvider } from "./theme-provider";
