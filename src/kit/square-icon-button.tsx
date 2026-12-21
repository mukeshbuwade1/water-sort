import {
  Icon,
  type IconName,
  type Theme,
  useFeedback,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { Pressable, StyleSheet } from 'react-native';

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    button: {
      width: t.size.button,
      height: t.size.button,
      borderRadius: t.radius.button,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.sunken,
      borderBottomWidth: t.size.buttonEdge,
      borderBottomColor: t.colors.edgeShade,
    },
    // Moves down onto its edge like the kit Button, so the two sit level when pressed.
    pressed: {
      height: t.size.button - 2,
      marginTop: 2,
      borderBottomWidth: 1,
    },
  });

type SquareIconButtonProps = {
  icon: IconName;
  /** What the button does, read by screen readers, such as "Home". */
  label: string;
  onPress: () => void;
};

/**
 * An icon button as tall as the kit Button, to sit beside one in a row, as Home sits beside Next
 * level. The kit's IconButton is a smaller circle for toolbars. Move it into the kit if another
 * game needs it.
 */
export function SquareIconButton({ icon, label, onPress }: SquareIconButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const { trigger } = useFeedback();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        trigger('tap');
        onPress();
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Icon name={icon} size={24} color="text" />
    </Pressable>
  );
}
