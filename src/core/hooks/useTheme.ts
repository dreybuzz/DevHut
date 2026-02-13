import { devhutColors, semanticColors } from '@/core/ui/colors'
import { Theme } from '@/core/types/module'

export function useTheme(): Theme {
  return {
    colors: devhutColors,

    getPrimaryColor: (intensity: 'light' | 'normal' | 'dark' = 'normal') => {
      const map: Record<string, string> = {
        light: devhutColors.primary[300],
        normal: devhutColors.primary[600],
        dark: devhutColors.primary[800],
      }
      return map[intensity]
    },

    getAccentColor: (intensity: 'light' | 'normal' | 'dark' = 'normal') => {
      const map: Record<string, string> = {
        light: devhutColors.accent[300],
        normal: devhutColors.accent[600],
        dark: devhutColors.accent[800],
      }
      return map[intensity]
    },

    gradients: {
      primary: `linear-gradient(135deg, ${devhutColors.primary[600]}, ${devhutColors.primary[800]})`,
      accent: `linear-gradient(135deg, ${devhutColors.accent[500]}, ${devhutColors.accent[700]})`,
      blend: `linear-gradient(135deg, ${devhutColors.primary[600]}, ${devhutColors.tertiary[600]})`,
    },
  }
}
