import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@pim/editor/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@pim/editor/components/ui/tooltip"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const isDark = theme !== "light"
  const nextTheme = isDark ? "light" : "dark"

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Switch to ${nextTheme} theme`}
            onClick={() => setTheme(nextTheme)}
          />
        }
      >
        {isDark ? <Sun /> : <Moon />}
      </TooltipTrigger>
      <TooltipContent>Use {nextTheme} theme</TooltipContent>
    </Tooltip>
  )
}
