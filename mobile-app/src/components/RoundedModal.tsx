import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { COLORS } from "../constants/colors";

type RoundedModalProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeLabel?: string;
  children: React.ReactNode;
};

export const RoundedModal: React.FC<RoundedModalProps> = ({
  visible,
  title,
  onClose,
  closeLabel = "Zatvori",
  children,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          style={styles.box}
          activeOpacity={1}
          onPress={() => {}}
        >
          <View style={styles.pill} />
          <Text style={styles.title}>{title}</Text>

          <View style={styles.body}>{children}</View>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.closeButtonText}>{closeLabel}</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  box: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: COLORS.background,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pill: {
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
    marginBottom: 14,
  },
  body: {
    gap: 10,
  },
  closeButton: {
    marginTop: 14,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingVertical: 9,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    alignItems: "center",
  },
  closeButtonText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: "600",
  },
});
