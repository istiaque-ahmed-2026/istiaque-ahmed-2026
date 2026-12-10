# AI Research Journal

This journal indexes completed academic studies, previous implementations and ongoing research notes. Each entry separates documented evidence, my contribution and outstanding verification.

## Completed academic group study

### [Investigating Salary Patterns Through Exploratory Data Analysis](https://github.com/istiaque-ahmed-2026/Projects-2026/tree/main/AI-Job-Salary-Analysis)

**Status:** Completed sixth-semester Statistics and Data Analysis group coursework at ULAB. Not a published paper or thesis.

**Research question:** How does recorded annual pay vary by role, experience, employer size and work arrangement, and how do preprocessing choices affect interpretation?

| Study detail | Documented value |
| --- | --- |
| Original observations | 151,445 |
| Attributes | 11 |
| Data period | 2020–2025 |
| Saved figures | 18 |
| Mean annual salary (USD) | $157,527.46 |
| Median annual salary (USD) | $146,100 |
| First-pass IQR retained observations | 115,591 |

**My contribution:** Charts and visual comparisons of salary ranges and job titles, as documented in the [academic report overview](https://github.com/istiaque-ahmed-2026/University-Academic-Works/blob/main/Semester-06/Course-Unverified/Statistics-and-Data-Analysis/Group-Project/Salary-Patterns-Group-Report-Overview.txt). The wider study and report were group work.

**Method:** Exploratory data analysis using Python, Pandas, NumPy, Matplotlib and Seaborn in Kaggle. The reported salary comparisons use the original observations and USD salary field; preprocessing experiments are documented separately.

**Evidence and reproduction**

| Resource | Purpose |
| --- | --- |
| [Portfolio case study](https://istiaque-ahmed-portfolio.vercel.app/research/ai-job-salary-analysis) | Accessible research overview |
| [Saved notebook](https://github.com/istiaque-ahmed-2026/Projects-2026/blob/main/AI-Job-Salary-Analysis/notebooks/AI-Job-Salary-Analysis.ipynb) | Original code and recorded outputs |
| [All 18 figures and findings](https://github.com/istiaque-ahmed-2026/Projects-2026/blob/main/AI-Job-Salary-Analysis/findings/RESEARCH-FINDINGS.md) | Charts, interpretations and provenance |
| [Dataset source record](https://github.com/istiaque-ahmed-2026/Projects-2026/blob/main/AI-Job-Salary-Analysis/dataset/SOURCE.md) | Kaggle dataset and version identifiers; licensing uncertainty |
| [Methodology and local setup](https://github.com/istiaque-ahmed-2026/Projects-2026/blob/main/AI-Job-Salary-Analysis/methodology/DATA-PREPROCESSING.md) | Preprocessing and reproduction steps |
| [Project documentation](https://github.com/istiaque-ahmed-2026/Projects-2026/tree/main/AI-Job-Salary-Analysis) | Full study context and limitations |

**Limitations and reproducibility:** These are historical sample results, not causal estimates or population-wide salaries. IQR filtering across year, salary and remote ratio may exclude legitimate observations. The exact CSV listing and redistribution terms remain unverified, so the dataset is not redistributed. The saved notebook includes a historical NameError and does not establish an uninterrupted run. An independent rerun is pending.

## Previous implementation

**[Low-Light Face Detection](https://github.com/istiaque-ahmed-2026/Projects-2026/tree/main/Low-Light-Face-Detection)** · Paper-inspired academic implementation. The student reports independently implementing and running the experiments in Google Colab. The early proposal references [HLA-Face (CVPR 2021)](https://arxiv.org/abs/2104.01984). Later archived experiment records show precision 36.29% → 48.23%, recall 11.89% → 19.22%, F1 17.91% → 27.49%, and throughput 354.9 → 129.9 FPS. These compare the recorded student's own baseline and improved endpoint, not the published paper. The [original Colab notebook](https://github.com/istiaque-ahmed-2026/Projects-2026/blob/main/Low-Light-Face-Detection/notebooks/LowLight_Face_Detection_Colab.ipynb) is now archived byte-for-byte. It includes five model configurations, setup/environment outputs, and evaluation code, but no saved final metrics. The notebook additionally refers to UniPrior as a comparison benchmark; final logs and independent reproduction remain pending.

## Ongoing research

| Initiative | Current stage |
| --- | --- |
| ULAB capstone | Topic selection: comparing AI applications for environmental problems in Bangladesh, dataset availability and evaluation feasibility. |
| Phitron AI/ML Thesis Track | Research exploration: sustainability and computer vision; the research question and dataset are not yet finalized. |

These are separate initiatives. Confirmed research questions, datasets, methods and results can be added as evidence becomes available.

## Paper review template

- Paper title, authors, year and DOI or official link
- Research question and contribution
- Dataset, method and evaluation protocol
- Findings, limitations and follow-up questions

## Experiment record template

- Objective and hypothesis
- Dataset source, version, split and permitted usage
- Baseline and proposed method
- Environment, dependencies, random seed and training configuration
- Metrics, results and limitations
- Reproduction instructions and evidence links

Only share material that is cleared for public release. Keep unpublished team work, private data, credentials and restricted datasets out of this repository. Report results with their actual evaluation protocol; do not imply publication or performance improvements without evidence.

[Back to profile](../README.md)
