import {createTheme, type PaletteMode, useTheme} from '@mui/material/styles';

const lightColors = {
  background: '#f1faee',
  surface: '#FFFFFF',
  surfaceMuted: '#F6FCF4',
  text: '#1d3557',
  textMuted: '#415A77',
  primary: '#1d3557',
  primaryHover: '#13243B',
  onPrimary: '#FFFFFF',
  accent: '#a8dadc',
  accentHover: '#92CED1',
  onAccent: '#1d3557',
  info: '#457b9d',
  infoStrong: '#2E5B78',
  error: '#e63946',
  errorStrong: '#B81D2A',
  errorHover: '#941621',
  onError: '#FFFFFF',
  errorSurface: '#FEF2F3',
  errorSurfaceHover: '#FDE3E5',
  errorBorder: '#F2B5BA',
  border: '#C9D9DC',
  divider: '#E1ECE9',
  header: '#1d3557',
  headerBorder: '#457b9d',
  onHeader: '#FFFFFF',
  navText: '#D7E8EA',
} as const;

type AppColors = {[Key in keyof typeof lightColors]: string};

const darkColors: AppColors = {
  ...lightColors,
  background: '#0F1D29',
  surface: '#182B3A',
  surfaceMuted: '#213746',
  text: '#EDF4F7',
  textMuted: '#B6C8D4',
  primary: '#A8DADC',
  primaryHover: '#92CED1',
  onPrimary: '#13243B',
  onAccent: '#13243B',
  info: '#8FBCD8',
  infoStrong: '#A8DADC',
  error: '#FF8992',
  errorStrong: '#FF8992',
  errorHover: '#FFA7AE',
  onError: '#3C0D15',
  errorSurface: '#351F2B',
  errorSurfaceHover: '#452635',
  errorBorder: '#965461',
  border: '#53697A',
  divider: '#334858',
  header: '#13243B',
};

export function getAppColors(mode: PaletteMode): AppColors {
  return mode === 'dark' ? darkColors : lightColors;
}

export function useAppColors(): AppColors {
  return getAppColors(useTheme().palette.mode);
}

export function createAppTheme(mode: PaletteMode) {
  const colors = getAppColors(mode);

  return createTheme({
    palette: {
      mode,
      primary: {
        main: colors.primary,
        dark: colors.primaryHover,
        light: colors.info,
        contrastText: colors.onPrimary,
      },
      secondary: {
        main: colors.accent,
        dark: colors.accentHover,
        light: colors.accent,
        contrastText: colors.onAccent,
      },
      info: {
        main: colors.info,
        dark: colors.infoStrong,
        light: colors.accent,
        contrastText: colors.surface,
      },
      success: {
        main: colors.infoStrong,
        light: colors.info,
        dark: colors.primary,
        contrastText: colors.surface,
      },
      error: {
        main: colors.errorStrong,
        dark: colors.errorHover,
        light: colors.error,
        contrastText: colors.onError,
      },
      background: {
        default: colors.background,
        paper: colors.surface,
      },
      text: {
        primary: colors.text,
        secondary: colors.textMuted,
      },
      divider: colors.divider,
    },
    shape: {
      borderRadius: 10,
    },
    typography: {
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      h1: {
        fontFamily: '"Bricolage Grotesque", sans-serif',
        fontWeight: 700,
        letterSpacing: '-0.02em',
        color: colors.text,
      },
      h2: {
        fontFamily: '"Bricolage Grotesque", sans-serif',
        fontWeight: 600,
        letterSpacing: '-0.015em',
        color: colors.text,
      },
      h3: {
        fontFamily: '"Bricolage Grotesque", sans-serif',
        fontWeight: 600,
        color: colors.text,
      },
      button: {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontWeight: 600,
        textTransform: 'none',
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            backgroundColor: colors.background,
            color: colors.text,
            colorScheme: mode,
            '--app-focus-color': colors.primary,
            scrollPaddingTop: '84px',
            '@media (max-width: 599px)': {scrollPaddingTop: '132px'},
          },
          body: {
            backgroundColor: colors.background,
            color: colors.text,
            minHeight: '100vh',
          },
        },
      },
      MuiAppBar: {
        defaultProps: {
          elevation: 0,
        },
      },
      MuiPaper: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiButtonBase: {
        styleOverrides: {
          root: {
            '&.Mui-focusVisible': {
              outline: '2px solid var(--app-focus-color)',
              outlineOffset: 2,
            },
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            minHeight: 44,
            borderRadius: 8,
            paddingInline: 18,
            transition:
              'background-color 150ms cubic-bezier(0.16, 1, 0.3, 1), border-color 150ms cubic-bezier(0.16, 1, 0.3, 1), transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: colors.surface,
            borderRadius: 8,
            minHeight: 44,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: colors.border,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: colors.info,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: colors.primary,
              borderWidth: 2,
            },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': {
              borderColor: colors.error,
            },
          },
          input: {
            paddingTop: 10.5,
            paddingBottom: 10.5,
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: colors.textMuted,
            fontWeight: 600,
            '&.Mui-focused': {
              color: colors.primary,
            },
            '&.Mui-error': {
              color: colors.errorStrong,
            },
          },
        },
      },
      MuiFormHelperText: {
        styleOverrides: {
          root: {
            marginLeft: 2,
            marginTop: 5,
            fontSize: '0.75rem',
            color: colors.textMuted,
            '&.Mui-error': {
              color: colors.errorStrong,
              fontWeight: 500,
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderBottomColor: colors.divider,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: 52,
            textTransform: 'none',
            fontWeight: 600,
          },
        },
      },
    },
  });
}
