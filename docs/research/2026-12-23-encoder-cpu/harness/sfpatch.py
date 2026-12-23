"""Adds AOMSF=name=int:name=int to libaom's all-intra speed features, for the one-at-a-time search. Experiment only."""
p='/w/src-lib/aom-fork/av1/encoder/speed_features.c';s=open(p).read()
F={'part_sf':'default_max_partition_size default_min_partition_size prune_rectangular_split_based_on_qidx prune_rect_part_using_4x4_var_deviation prune_rect_part_using_none_pred_mode prune_sub_8x8_partition_level prune_part4_search use_square_partition_only_threshold intra_cnn_based_part_prune_level ext_partition_eval_thresh less_rectangular_check_level partition_search_type partition_search_breakout_rate_thr partition_search_breakout_dist_thr',
'intra_sf':'top_intra_model_count_allowed adapt_top_model_rd_count_using_neighbors intra_pruning_with_hog prune_luma_odd_delta_angles_in_intra prune_filter_intra_level cfl_search_range prune_chroma_modes_using_luma_winner prune_smooth_intra_mode_for_chroma prune_palette_search_level prune_luma_palette_size_search_level early_term_chroma_palette_size_search disable_smooth_intra',
'tx_sf':'prune_intra_tx_depths_using_nn intra_tx_size_search_init_depth_sqr intra_tx_size_search_init_depth_rect tx_size_search_lgr_block use_rd_based_breakout_for_intra_tx_search',
'tx_sf.tx_type_search':'winner_mode_tx_type_pruning prune_tx_type_est_rd fast_intra_tx_type_search prune_2d_txfm_mode prune_tx_type_using_stats ml_tx_split_thresh skip_tx_search use_reduced_intra_txset',
'rd_sf':'perform_coeff_opt tx_domain_dist_level tx_domain_dist_thres_level',
'lpf_sf':'cdef_pick_method lpf_pick',
'winner_mode_sf':'multi_winner_mode_type prune_winner_mode_eval_level dc_blk_pred_level tx_size_search_level',
'rt_sf':'mode_search_skip_flags var_part_split_threshold_shift'}
body='\n'.join(f'  if ((e = sf_env("{n}")) != -999) sf->{g}.{n} = e;' for g,l in F.items() for n in l.split())
code='''#include <stdlib.h>
#include <string.h>
static int sf_env(const char *n) {
  const char *s = getenv("AOMSF");
  const size_t l = strlen(n);
  while (s && *s) {
    if (!strncmp(s, n, l) && s[l] == '=') return atoi(s + l + 1);
    s = strchr(s, ':');
    if (s) ++s;
  }
  return -999;
}
static void sf_override(SPEED_FEATURES *const sf) {
  int e;
'''+body+'\n}\n'
a='static void set_allintra_speed_feature_framesize_dependent('
i=s.index(a);s=s[:i]+code+s[i:]
import re
for fn in('set_allintra_speed_feature_framesize_dependent','set_allintra_speed_features_framesize_independent'):
    i=s.index('static void '+fn+'(');j=s.index('\n}\n',i);s=s[:j]+'\n  sf_override(sf);'+s[j:]
open(p,'w').write(s)
