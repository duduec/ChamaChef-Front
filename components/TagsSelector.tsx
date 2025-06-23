// components/TagsSelector.tsx
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

const TAGS = [
  'Cozinheiro', 'Auxiliar', 'Chef', 'Confeiteiro', 'Garçom',
  'Outros', 'Freelancer', 'Emprego Fixo', 'Ambos'
];

interface Props {
  selected: string[];
  onChange: (tags: string[]) => void;
}

export default function TagsSelector({ selected, onChange }: Props) {
  const toggleTag = (tag: string) => {
    if (selected.includes(tag)) {
      onChange(selected.filter(t => t !== tag));
    } else {
      onChange([...selected, tag]);
    }
  };

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {TAGS.map(tag => {
        const isActive = selected.includes(tag);
        return (
          <TouchableOpacity
            key={tag}
            onPress={() => toggleTag(tag)}
            style={{
              backgroundColor: isActive ? '#FF5A36' : '#fff',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
              margin: 4,
            }}
          >
            <Text style={{ color: isActive ? '#fff' : '#000' }}>{tag}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
