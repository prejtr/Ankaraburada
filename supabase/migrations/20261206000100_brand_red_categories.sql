-- Marka paleti beyaz + kırmızıya geçti: tohum kategorilerin renkleri tek marka kırmızısına
-- çekilir. Yalnızca hâlâ ilk tohum rengini taşıyan kategoriler değişir; yönetim panelinden
-- özellikle değiştirilmiş renklere dokunulmaz.
update public.categories set color = '#E30A17'
 where upper(color) in ('#2F7D5B', '#73511A', '#223155', '#4F618D', '#986C22', '#2E406B', '#4C7A3F',
                        '#B5584A', '#9A463A', '#7D3830', '#2E6CA8', '#D9A441', '#C97464', '#5E8C3A', '#B8372B');
